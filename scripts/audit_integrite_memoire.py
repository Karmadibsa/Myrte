#!/usr/bin/env python3
"""Audit maison complet d'intégrité académique, similarité sémantique multi-modèles
(Open Access texte intégral + résumés DOI + sources web/PDF) et contrôle des liens.

Lit directement le .docx maître (sans artefact PDF), extrait phrases et fenêtres
de 2 phrases par section exacte, récupère les textes Open Access (Europe PMC /
Unpaywall) et sources web françaises hors-DOI, puis compare via un ensemble de
modèles multilingues locaux (MPNet + E5-base en mode complet) et n-grammes de 5 mots.
"""

from __future__ import annotations

import argparse
from concurrent.futures import ThreadPoolExecutor, as_completed
import gc
import html
from html.parser import HTMLParser
import io
import json
from pathlib import Path
import re
import time
import unicodedata
from urllib.parse import quote, quote_plus
import xml.etree.ElementTree as ET
import zipfile

import numpy as np
from pypdf import PdfReader
import requests

REPO_ROOT = Path(__file__).resolve().parent.parent
DEFAULT_DOCX = REPO_ROOT / "docs/memoire/livrable-2/06 — Livrable 2 — Revue de littérature et protocole méthodologique.docx"
DEFAULT_OUT = REPO_ROOT / "reports/plagiat"
GITHUB_QR_URL = "https://github.com/Karmadibsa/Myrte"
NOTION_URL_FRAGMENT = "app.notion.com/"

W_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
R_NS = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"

MODEL_MPNET = "sentence-transformers/paraphrase-multilingual-mpnet-base-v2"
MODEL_E5 = "intfloat/multilingual-e5-base"
MODEL_MINILM = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"

BROWSER_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
    ),
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,application/pdf;q=0.8,*/*;q=0.7",
    "Accept-Language": "fr-FR,fr;q=0.9,en;q=0.8",
}

ABREVIATIONS = [
    "et al.", "s. d.", "p.", "pp.", "cf.", "ex.", "art.", "vs.", "env.",
    "min.", "e.g.", "i.e.", "n°", "fig.", "éd.", "vol.", "no.", "al.",
    "coll.", "op.", "cit.",
]

INSTITUTIONAL_PATTERNS = [
    "autorite de regulation des communications electroniques",
    "postes et de la distribution de la presse",
    "commission nationale de l informatique et des libertes",
    "reglement ue 2016 679",
    "reglement ue 2017 745",
    "protection des personnes physiques a l egard du traitement",
    "libre circulation de ces donnees",
    "analyse d impact relative a la protection des donnees",
    "groupe de travail article 29",
    "dispositifs medicaux",
]


def wtag(name: str) -> str:
    return f"{{{W_NS}}}{name}"


def p_text(el: ET.Element) -> str:
    return "".join(t.text or "" for t in el.findall(f".//{wtag('t')}"))


def p_style(el: ET.Element) -> str:
    p_pr = el.find(wtag("pPr"))
    if p_pr is None:
        return ""
    ps = p_pr.find(wtag("pStyle"))
    return ps.attrib.get(wtag("val"), "") if ps is not None else ""


def clean_spaces(text: str) -> str:
    text = re.sub(r"\s+", " ", text).strip()
    return text


def split_sentences(text: str, min_words: int = 8) -> list[str]:
    text = clean_spaces(text)
    if not text:
        return []
    prot = text
    for i, ab in enumerate(ABREVIATIONS):
        prot = re.sub(re.escape(ab), ab.replace(".", f"@@AB{i}@@"), prot, flags=re.IGNORECASE)
    raw_parts = re.split(r"(?<=[.!?])\s+(?=[A-ZÀ-Ý«\"(\d])|\s+[•▪]\s+|\s+-\s+(?=[A-ZÀ-Ý])", prot)
    out: list[str] = []
    for part in raw_parts:
        for i, ab in enumerate(ABREVIATIONS):
            part = part.replace(f"@@AB{i}@@", ".")
        part = part.strip(" •▪-")
        if len(part.split()) >= min_words:
            out.append(part)
    return out


def strip_citations(phrase: str) -> str:
    return clean_spaces(re.sub(r"\([^()]*\b(?:19|20)\d{2}[a-z]?[^()]*\)", " ", phrase))


def norm_words(text: str) -> list[str]:
    t = unicodedata.normalize("NFKC", text.lower())
    # Strip diacritics only inside institutional checks; keep accented tokens for n-gram comparison
    return re.findall(r"\w+", t)


def ascii_fold(text: str) -> str:
    nfkd = unicodedata.normalize("NFKD", text.lower())
    stripped = "".join(ch for ch in nfkd if not unicodedata.combining(ch))
    return " ".join(re.findall(r"[a-z0-9]+", stripped))


def extract_ngrams(text: str, n: int = 5) -> set[str]:
    words = norm_words(text)
    if len(words) < n:
        return set()
    return {" ".join(words[i:i + n]) for i in range(len(words) - n + 1)}


def is_institutional_match(ngrams: list[str]) -> bool:
    if not ngrams:
        return False
    for g in ngrams:
        folded = ascii_fold(g)
        if not any(pat in folded or folded in pat for pat in INSTITUTIONAL_PATTERNS):
            return False
    return True


def extract_docx_units_and_urls(docx_path: Path) -> tuple[list[dict], list[str], list[str], list[str]]:
    """Read DOCX XML directly to build thesis units (sentences + 2-sentence windows) and URLs."""
    with zipfile.ZipFile(docx_path, "r") as zf:
        doc = ET.fromstring(zf.read("word/document.xml"))
        rels = ET.fromstring(zf.read("word/_rels/document.xml.rels"))

    all_urls = sorted({
        el.attrib.get("Target", "")
        for el in rels
        if el.attrib.get("Target", "").startswith(("http://", "https://"))
    })
    dois: list[str] = []
    web_urls: list[str] = []
    qr_urls: list[str] = []
    for u in all_urls:
        m = re.search(r"doi\.org/(10\.\d{4,9}/\S+)", u)
        if m:
            d = m.group(1).rstrip(".,;)")
            if d not in dois:
                dois.append(d)
        elif NOTION_URL_FRAGMENT in u:
            qr_urls.append(u)
        else:
            web_urls.append(u)
    if GITHUB_QR_URL not in qr_urls:
        qr_urls.append(GITHUB_QR_URL)

    body = doc.find(wtag("body"))
    assert body is not None, "word/document.xml sans <w:body>"
    children = list(body)

    sec1_idx = next(
        i for i, ch in enumerate(children)
        if ch.tag == wtag("p") and p_style(ch) == "Titre1" and p_text(ch).strip().startswith("1. Introduction")
    )
    ann_cover_idx = next(
        i for i, ch in enumerate(children)
        if ch.tag == wtag("p") and p_text(ch).strip().startswith("ANNEXES MÉTHODOLOGIQUES")
    )
    ann_a_idx = next(
        i for i, ch in enumerate(children)
        if ch.tag == wtag("p") and p_text(ch).strip().startswith("A. Matrice de synthèse")
    )
    ann_b_idx = next(
        i for i, ch in enumerate(children)
        if ch.tag == wtag("p") and p_text(ch).strip().startswith("B. Notice d’information")
    )

    blocks: list[tuple[str, str]] = []

    def walk_range(start: int, end: int, initial_sec: str) -> None:
        cur_sec = initial_sec
        for ch in children[start:end]:
            if ch.tag == wtag("p"):
                txt = clean_spaces(p_text(ch))
                if not txt:
                    continue
                st = p_style(ch)
                if st in ("Titre1", "Titre2", "Titre3") or re.match(r"^(A\.\d+\.|[1-5](\.\d+)?\.)\s+\S", txt):
                    cur_sec = txt[:95]
                    continue
                if txt.startswith(("Tableau ", "Figure ", "Note.", "Où trouver ces codes")):
                    continue
                blocks.append((cur_sec, txt))
            elif ch.tag == wtag("tbl"):
                rows = ch.findall(f".//{wtag('tr')}")
                for r_i, tr in enumerate(rows):
                    if r_i == 0:
                        # Skip table header row
                        continue
                    cells = [clean_spaces(p_text(tc)) for tc in tr.findall(f"./{wtag('tc')}")]
                    cells = [c for c in cells if c]
                    if not cells:
                        continue
                    row_txt = ". ".join(cells)
                    blocks.append((f"{cur_sec} (Tableau)", row_txt))

    walk_range(sec1_idx, ann_cover_idx, "1. Introduction et rappel de la problématique")
    walk_range(ann_a_idx, ann_b_idx, "Annexe A — Matrice des sources")

    units: list[dict] = []
    seen_units: set[str] = set()
    for sec, btxt in blocks:
        sents = split_sentences(btxt, min_words=8)
        for s in sents:
            if s not in seen_units:
                seen_units.add(s)
                units.append({"section": sec, "kind": "phrase", "texte": s})
        for i in range(len(sents) - 1):
            win = f"{sents[i]} {sents[i + 1]}"
            if len(win.split()) <= 85 and win not in seen_units:
                seen_units.add(win)
                units.append({"section": sec, "kind": "fenêtre 2 phrases", "texte": win})

    return units, dois, web_urls, qr_urls


def _http_get(session: requests.Session, url: str, timeout: int = 20, **kw) -> requests.Response | None:
    for attempt in range(2):
        try:
            r = session.get(url, timeout=timeout, **kw)
            if r.status_code == 429:
                time.sleep(2.5 * (attempt + 1))
                continue
            return r
        except Exception:
            time.sleep(1.0)
    return None


def _reconstruct_openalex_abstract(inv: dict | None) -> str | None:
    if not inv:
        return None
    pos = {}
    for word, idxs in inv.items():
        for i in idxs:
            pos[i] = word
    return " ".join(pos[i] for i in sorted(pos))


def _fetch_abstract_fallback(session: requests.Session, doi: str, email: str) -> tuple[str | None, str | None, str | None]:
    # 1. OpenAlex
    r = _http_get(session, f"https://api.openalex.org/works/https://doi.org/{doi}", params={"mailto": email})
    if r and r.status_code == 200:
        j = r.json()
        abs_txt = _reconstruct_openalex_abstract(j.get("abstract_inverted_index"))
        if abs_txt and len(abs_txt.split()) >= 25:
            return abs_txt, j.get("title"), "OpenAlex"
    # 2. Crossref
    r = _http_get(session, f"https://api.crossref.org/works/{quote(doi)}", params={"mailto": email})
    if r and r.status_code == 200:
        msg = r.json().get("message", {})
        raw_abs = msg.get("abstract")
        if raw_abs:
            clean = clean_spaces(html.unescape(re.sub(r"<[^>]+>", " ", raw_abs)))
            if len(clean.split()) >= 25:
                tit = (msg.get("title") or [None])[0]
                return clean, tit, "Crossref"
    return None, None, None


def _parse_epmc_xml(xml_bytes: bytes) -> str:
    root = ET.fromstring(xml_bytes)
    skip_tags = {"ref-list", "ack", "fn-group", "table-wrap", "fig", "supplementary-material"}
    chunks: list[str] = []

    def walk(el: ET.Element) -> None:
        local = el.tag.split("}")[-1]
        if local in skip_tags:
            return
        if local in ("abstract", "p", "title"):
            txt = clean_spaces("".join(el.itertext()))
            if len(txt.split()) >= 7:
                chunks.append(txt)
            return
        for ch in el:
            walk(ch)

    walk(root)
    return "\n".join(chunks)


def _extract_pdf_text_bytes(pdf_bytes: bytes, max_pages: int = 22) -> str:
    reader = PdfReader(io.BytesIO(pdf_bytes))
    pages_txt = []
    for pg in reader.pages[:max_pages]:
        t = pg.extract_text() or ""
        t = re.sub(r"-\n(?=\w)", "", t)
        t = clean_spaces(t)
        pages_txt.append(t)
    full = "\n".join(pages_txt)
    m = re.search(r"\b(References|Bibliography|Acknowledgements)\b", full)
    if m and m.start() > len(full) * 0.45:
        full = full[:m.start()]
    return full


class _CleanHTMLParser(HTMLParser):
    SKIP = {"script", "style", "nav", "header", "footer", "svg", "noscript"}
    BLOCKS = {"p", "div", "li", "h1", "h2", "h3", "h4", "h5", "h6", "td", "th", "br", "article", "section"}

    def __init__(self) -> None:
        super().__init__()
        self._skip_depth = 0
        self.parts: list[str] = []

    def handle_starttag(self, tag: str, attrs) -> None:
        t = tag.lower()
        if t in self.SKIP:
            self._skip_depth += 1
        elif t in self.BLOCKS and self._skip_depth == 0:
            self.parts.append("\n")

    def handle_endtag(self, tag: str) -> None:
        t = tag.lower()
        if t in self.SKIP and self._skip_depth > 0:
            self._skip_depth -= 1
        elif t in self.BLOCKS and self._skip_depth == 0:
            self.parts.append("\n")

    def handle_data(self, data: str) -> None:
        if self._skip_depth == 0 and data.strip():
            self.parts.append(" " + data.strip())


def _extract_html_text(raw_html: str) -> str:
    parser = _CleanHTMLParser()
    parser.feed(raw_html)
    txt = html.unescape("".join(parser.parts))
    lines = [clean_spaces(ln) for ln in txt.splitlines() if len(ln.strip()) > 0]
    return "\n".join(lines)


def dedup_sentences(text: str, min_words: int = 7, cap: int = 180) -> list[str]:
    seen: set[str] = set()
    out: list[str] = []
    for block in text.splitlines():
        for s in split_sentences(block, min_words=min_words):
            if s not in seen:
                seen.add(s)
                out.append(s)
                if len(out) >= cap:
                    return out
    return out


def acquire_corpus(
    dois: list[str],
    web_urls: list[str],
    cache_path: Path,
    legacy_cache_path: Path,
    email: str,
    hors_ligne: bool,
) -> dict:
    legacy = json.loads(legacy_cache_path.read_text(encoding="utf-8")) if legacy_cache_path.exists() else {}
    cache = json.loads(cache_path.read_text(encoding="utf-8")) if cache_path.exists() else {"dois": {}, "web": {}}
    doi_cache: dict = cache.setdefault("dois", {})
    web_cache: dict = cache.setdefault("web", {})

    session = requests.Session()
    session.headers.update(BROWSER_HEADERS)

    if not hors_ligne:
        # 1. DOIs: Open Access Full-Text (Europe PMC XML / Unpaywall PDF) + Abstract fallback
        for idx, doi in enumerate(dois, 1):
            entry = doi_cache.get(doi)
            if entry and entry.get("sentences"):
                continue
            print(f"  [DOI {idx}/{len(dois)}] {doi} ...", end=" ", flush=True)
            title = (legacy.get(doi) or {}).get("titre") or doi
            abs_text = (legacy.get(doi) or {}).get("resume")
            abs_source = (legacy.get(doi) or {}).get("source")
            full_text = None
            source_kind = "resume"
            provider = abs_source or ""

            # Try Europe PMC core search for abstract & PMCID full text XML
            r_epmc = _http_get(
                session,
                "https://www.ebi.ac.uk/europepmc/webservices/rest/search",
                params={"query": f'DOI:"{doi}"', "resultType": "core", "format": "json"},
                timeout=18,
            )
            pmcid = None
            if r_epmc and r_epmc.status_code == 200:
                res = r_epmc.json().get("resultList", {}).get("result", [])
                if res:
                    title = res[0].get("title") or title
                    if not abs_text and res[0].get("abstractText"):
                        abs_text = clean_spaces(re.sub(r"<[^>]+>", " ", html.unescape(res[0]["abstractText"])))
                        abs_source = "Europe PMC"
                    pmcid = res[0].get("pmcid")

            if pmcid:
                r_xml = _http_get(session, f"https://www.ebi.ac.uk/europepmc/webservices/rest/{pmcid}/fullTextXML", timeout=22)
                if r_xml and r_xml.status_code == 200 and r_xml.content.lstrip().startswith(b"<"):
                    try:
                        parsed = _parse_epmc_xml(r_xml.content)
                        if len(parsed.split()) >= 200:
                            full_text = parsed
                            source_kind = "texte_integral_oa"
                            provider = f"Europe PMC FullText ({pmcid})"
                    except Exception:
                        pass

            # Try Unpaywall PDF if Europe PMC full text unavailable
            if not full_text:
                r_upw = _http_get(session, f"https://api.unpaywall.org/v2/{quote(doi)}", params={"email": email}, timeout=18)
                if r_upw and r_upw.status_code == 200:
                    uj = r_upw.json()
                    title = uj.get("title") or title
                    loc = uj.get("best_oa_location") or {}
                    pdf_url = loc.get("url_for_pdf")
                    if pdf_url:
                        r_pdf = _http_get(session, pdf_url, timeout=22, allow_redirects=True)
                        if r_pdf and r_pdf.status_code == 200 and len(r_pdf.content) <= 12 * 1024 * 1024:
                            if r_pdf.content[:4] == b"%PDF" or "pdf" in r_pdf.headers.get("Content-Type", "").lower():
                                try:
                                    parsed_pdf = _extract_pdf_text_bytes(r_pdf.content, max_pages=20)
                                    if len(parsed_pdf.split()) >= 200:
                                        full_text = parsed_pdf
                                        source_kind = "texte_integral_oa"
                                        provider = "Unpaywall OA PDF"
                                except Exception:
                                    pass

            if not full_text and not abs_text:
                abs_text, fb_title, fb_src = _fetch_abstract_fallback(session, doi, email)
                title = fb_title or title
                abs_source = fb_src

            raw_text = "\n".join(x for x in (abs_text, full_text) if x)
            sents = dedup_sentences(raw_text, min_words=7, cap=180)
            if not sents and abs_text:
                sents = [abs_text]
            doi_cache[doi] = {
                "titre": title,
                "source_kind": source_kind if full_text else ("resume" if sents else "manquant"),
                "provider": provider or (abs_source or "indisponible"),
                "sentences": sents,
            }
            print(f"{doi_cache[doi]['provider']} ({len(sents)} phrases)")
            time.sleep(0.2)

        # 2. Non-DOI French Web & PDF sources
        for idx, url in enumerate(web_urls, 1):
            if web_cache.get(url) and web_cache[url].get("status") == "ok":
                continue
            print(f"  [WEB {idx}/{len(web_urls)}] {url} ...", end=" ", flush=True)
            r_w = _http_get(session, url, timeout=20, allow_redirects=True)
            if not r_w:
                web_cache[url] = {"status": "erreur_reseau", "http_code": None, "sentences": []}
                print("erreur réseau")
                continue
            ct = r_w.headers.get("Content-Type", "").lower()
            if r_w.status_code >= 400:
                web_cache[url] = {"status": f"http_{r_w.status_code}", "http_code": r_w.status_code, "sentences": []}
                print(f"HTTP {r_w.status_code}")
                continue
            sents: list[str] = []
            kind = "web"
            try:
                if "pdf" in ct or url.lower().endswith(".pdf") or r_w.content[:4] == b"%PDF":
                    kind = "pdf_reglementaire"
                    txt = _extract_pdf_text_bytes(r_w.content, max_pages=25)
                    sents = dedup_sentences(txt, min_words=7, cap=200)
                else:
                    txt = _extract_html_text(r_w.text)
                    sents = dedup_sentences(txt, min_words=7, cap=150)
            except Exception as exc:
                web_cache[url] = {"status": f"erreur_parse:{type(exc).__name__}", "http_code": r_w.status_code, "sentences": []}
                print("erreur parse")
                continue

            status = "ok" if len(sents) >= 2 else "js_vide_ou_trop_court"
            web_cache[url] = {
                "status": status,
                "http_code": r_w.status_code,
                "source_kind": kind,
                "sentences": sents,
            }
            print(f"{status} ({len(sents)} phrases)")

    cache_path.parent.mkdir(parents=True, exist_ok=True)
    cache_path.write_text(json.dumps(cache, ensure_ascii=False, indent=1), encoding="utf-8")
    return cache


def encode_model_scores(
    model_name: str,
    thesis_texts: list[str],
    source_texts: list[str],
    prefix: str = "",
) -> np.ndarray:
    from sentence_transformers import SentenceTransformer

    t0 = time.time()
    print(f"Chargement du modèle {model_name} ...")
    model = SentenceTransformer(model_name)
    q_in = [prefix + t for t in thesis_texts]
    s_in = [prefix + s for s in source_texts]
    emb_t = model.encode(q_in, batch_size=64, normalize_embeddings=True, show_progress_bar=False)
    emb_s = model.encode(s_in, batch_size=64, normalize_embeddings=True, show_progress_bar=False)
    sims = np.asarray(emb_t, dtype=np.float32) @ np.asarray(emb_s, dtype=np.float32).T
    del model, emb_t, emb_s
    gc.collect()
    print(f"  -> {model_name} terminé en {time.time() - t0:.1f}s ({sims.shape[0]}x{sims.shape[1]})")
    return sims


def compare_multi_model(
    units: list[dict],
    corpus: dict,
    mode: str,
) -> tuple[list[dict], list[dict]]:
    source_items: list[dict] = []
    for doi, info in corpus.get("dois", {}).items():
        for s in info.get("sentences", []):
            source_items.append({
                "id": doi,
                "titre": info.get("titre") or doi,
                "source_kind": info.get("source_kind", "resume"),
                "provider": info.get("provider", ""),
                "url": f"https://doi.org/{doi}",
                "texte": s,
            })
    for url, info in corpus.get("web", {}).items():
        for s in info.get("sentences", []):
            source_items.append({
                "id": url,
                "titre": url,
                "source_kind": info.get("source_kind", "web"),
                "provider": "Web/PDF direct",
                "url": url,
                "texte": s,
            })

    thesis_clean = [strip_citations(u["texte"]) for u in units]
    source_texts = [it["texte"] for it in source_items]

    if mode == "complet" and source_items:
        sims_mpnet = encode_model_scores(MODEL_MPNET, thesis_clean, source_texts, prefix="")
        sims_e5 = encode_model_scores(MODEL_E5, thesis_clean, source_texts, prefix="query: ")
        # Combined selection prefers semantic alignment calibrated across MPNet and E5
        combined = np.maximum(sims_mpnet, sims_e5 - 0.05)
        best_idx = combined.argmax(axis=1)
    elif mode == "rapide" and source_items:
        sims_mpnet = encode_model_scores(MODEL_MINILM, thesis_clean, source_texts, prefix="")
        sims_e5 = np.zeros_like(sims_mpnet)
        best_idx = sims_mpnet.argmax(axis=1)
    else:
        sims_mpnet = np.zeros((len(units), 0), dtype=np.float32)
        sims_e5 = np.zeros((len(units), 0), dtype=np.float32)
        best_idx = np.zeros(len(units), dtype=int)

    src_ngrams = [extract_ngrams(it["texte"], n=5) for it in source_items]

    results: list[dict] = []
    for i, u in enumerate(units):
        ug = extract_ngrams(u["texte"], n=5)
        common: list[str] = []
        lex_idx = None
        if ug:
            for j, sg in enumerate(src_ngrams):
                inter = ug & sg
                if len(inter) > len(common):
                    common = sorted(inter)
                    lex_idx = j

        inst_only = is_institutional_match(common)
        sem_idx = int(best_idx[i]) if source_items else None
        s_mp = float(sims_mpnet[i, sem_idx]) if sem_idx is not None else 0.0
        s_e5 = float(sims_e5[i, sem_idx]) if sem_idx is not None else 0.0

        # Determine alert level
        level = 0
        reason = ""
        if common and not inst_only:
            level, reason = 3, "Suite exacte ≥ 5 mots (non institutionnelle)"
        elif mode == "complet" and ((s_mp >= 0.88 and s_e5 >= 0.91) or s_mp >= 0.91):
            level, reason = 3, "Très proche sur les deux modèles"
        elif mode == "complet" and ((s_mp >= 0.80 and s_e5 >= 0.86) or s_mp >= 0.84 or (common and inst_only)):
            level = 2
            reason = "Dénomination officielle / texte légal" if inst_only else "Proche (MPNet + E5) : vérifier reformulation"
        elif mode == "rapide" and (s_mp >= 0.80 or (common and inst_only)):
            level = 2 if s_mp >= 0.80 or inst_only else 1
            reason = "Dénomination officielle" if inst_only else "Proche (MiniLM)"
        elif mode == "complet" and (s_mp >= 0.78 or s_e5 >= 0.88):
            level, reason = 1, "À surveiller"

        match_idx = lex_idx if (common and lex_idx is not None) else sem_idx
        if common and lex_idx is not None and source_items:
            s_mp_disp = float(sims_mpnet[i, lex_idx])
            s_e5_disp = float(sims_e5[i, lex_idx])
        else:
            s_mp_disp, s_e5_disp = s_mp, s_e5

        results.append({
            **u,
            "level": level,
            "reason": reason,
            "score_mpnet": round(s_mp_disp, 3),
            "score_e5": round(s_e5_disp, 3),
            "ngrams": common[:5],
            "institutional": inst_only,
            "match_idx": match_idx,
        })

    return results, source_items


def check_one_url(url: str, label: str) -> dict:
    s = requests.Session()
    s.headers.update(BROWSER_HEADERS)
    for method in ("head", "get"):
        try:
            r = getattr(s, method)(url, timeout=15, allow_redirects=True)
            # Many publishers return 403/405 to HEAD; retry GET cleanly
            if method == "head" and r.status_code in (403, 405, 406):
                continue
            final_url = r.url
            note = ""
            if r.status_code < 400 and method == "get":
                body_low = r.text[:2500].lower()
                if "app.notion.com" in url and ("login" in final_url.lower() or "sign in" in body_low):
                    note = "Attention : page Notion peut nécessiter une connexion ou JS"
            return {"label": label, "url": url, "status": r.status_code, "final_url": final_url, "ok": r.status_code < 400, "note": note}
        except Exception as exc:
            if method == "get":
                return {"label": label, "url": url, "status": 0, "final_url": url, "ok": False, "note": type(exc).__name__}
    # Final GET fallback
    try:
        r = s.get(url, timeout=15, allow_redirects=True)
        return {"label": label, "url": url, "status": r.status_code, "final_url": r.url, "ok": r.status_code < 400, "note": ""}
    except Exception as exc:
        return {"label": label, "url": url, "status": 0, "final_url": url, "ok": False, "note": type(exc).__name__}


def check_all_links(dois: list[str], web_urls: list[str], qr_urls: list[str]) -> list[dict]:
    targets = [(u, "QR Code") for u in qr_urls]
    targets += [(f"https://doi.org/{d}", "DOI Biblio") for d in dois]
    targets += [(u, "Web Biblio") for u in web_urls]
    results: list[dict] = []
    with ThreadPoolExecutor(max_workers=8) as pool:
        futs = {pool.submit(check_one_url, u, lbl): (u, lbl) for u, lbl in targets}
        for fut in as_completed(futs):
            results.append(fut.result())
    order_rank = {"QR Code": 0, "Web Biblio": 1, "DOI Biblio": 2}
    results.sort(key=lambda x: (x["ok"], order_rank.get(x["label"], 9), x["url"]))
    return results


def google_link(phrase: str) -> str:
    words = strip_citations(phrase).split()
    mid = max(0, len(words) // 2 - 5)
    extrait = " ".join(words[mid:mid + 10]).strip(" ,;:.")
    return f"https://www.google.com/search?q={quote_plus(chr(34) + extrait + chr(34))}"


def scholar_link(phrase_src: str) -> str:
    extrait = " ".join(phrase_src.split()[:12]).strip(" ,;:.")
    return f"https://scholar.google.com/scholar?q={quote_plus(chr(34) + extrait + chr(34))}"


def write_reports(
    out_dir: Path,
    units: list[dict],
    corpus: dict,
    results: list[dict],
    source_items: list[dict],
    links_check: list[dict],
    mode: str,
) -> tuple[Path, Path]:
    out_dir.mkdir(parents=True, exist_ok=True)
    html_path = out_dir / "rapport_integrite_complet.html"
    json_path = out_dir / "resume_audit_v2.json"

    doi_entries = corpus.get("dois", {})
    web_entries = corpus.get("web", {})
    n_oa = sum(1 for v in doi_entries.values() if v.get("source_kind") == "texte_integral_oa")
    n_abs = sum(1 for v in doi_entries.values() if v.get("sentences"))
    n_web_ok = sum(1 for v in web_entries.values() if v.get("status") == "ok")
    n_phrases = sum(1 for u in units if u["kind"] == "phrase")
    n_wins = sum(1 for u in units if u["kind"] != "phrase")

    alerts = sorted([r for r in results if r["level"] > 0], key=lambda r: (-r["level"], -r["score_mpnet"], -r["score_e5"]))
    lvl_counts = {
        3: sum(1 for r in alerts if r["level"] == 3),
        2: sum(1 for r in alerts if r["level"] == 2),
        1: sum(1 for r in alerts if r["level"] == 1),
    }

    links_ok = sum(1 for lk in links_check if lk["ok"])
    links_warn = [lk for lk in links_check if not lk["ok"] or lk["note"]]

    summary_data = {
        "mode": mode,
        "units_total": len(units),
        "units_phrases": n_phrases,
        "units_windows": n_wins,
        "source_sentences_total": len(source_items),
        "dois_total": len(doi_entries),
        "dois_with_content": n_abs,
        "dois_oa_fulltext": n_oa,
        "web_total": len(web_entries),
        "web_ok": n_web_ok,
        "alerts_counts": lvl_counts,
        "alerts": [
            {
                "level": r["level"],
                "reason": r["reason"],
                "section": r["section"],
                "kind": r["kind"],
                "score_mpnet": r["score_mpnet"],
                "score_e5": r["score_e5"],
                "ngrams": r["ngrams"],
                "texte_fr": r["texte"],
                "source_texte": source_items[r["match_idx"]]["texte"] if r["match_idx"] is not None else "",
                "source_kind": source_items[r["match_idx"]]["source_kind"] if r["match_idx"] is not None else "",
                "source_url": source_items[r["match_idx"]]["url"] if r["match_idx"] is not None else "",
            }
            for r in alerts
        ],
        "links_total": len(links_check),
        "links_ok": links_ok,
        "links_check": links_check,
        "web_status": {u: {"status": v.get("status"), "n_sents": len(v.get("sentences", []))} for u, v in web_entries.items()},
        "doi_status": {d: {"kind": v.get("source_kind"), "provider": v.get("provider"), "n_sents": len(v.get("sentences", []))} for d, v in doi_entries.items()},
    }
    json_path.write_text(json.dumps(summary_data, ensure_ascii=False, indent=2), encoding="utf-8")

    bg_map = {3: "#f8d7da", 2: "#fff3cd", 1: "#e7f1ff"}
    kind_badge = {
        "texte_integral_oa": "Texte intégral OA",
        "resume": "Résumé DOI",
        "web": "Page web",
        "pdf_reglementaire": "PDF officiel",
    }

    alert_rows = []
    for r in alerts:
        src = source_items[r["match_idx"]] if r["match_idx"] is not None else None
        src_html = ""
        if src:
            kb = kind_badge.get(src["source_kind"], src["source_kind"])
            src_html = (
                f'<div><span class="badge">{html.escape(kb)}</span> '
                f'<span class="src">{html.escape(src["texte"])}</span></div>'
                f'<div class="meta">→ <a href="{html.escape(src["url"])}" target="_blank">{html.escape(src["titre"][:110])}</a> · '
                f'<a href="{scholar_link(src["texte"])}" target="_blank">Scholar</a></div>'
            )
        ng_html = f'<div class="ng">5-grammes communs : {html.escape(" | ".join(r["ngrams"]))}</div>' if r["ngrams"] else ""
        alert_rows.append(
            f'<tr style="background:{bg_map[r["level"]]}">'
            f'<td><b>Niv. {r["level"]} — {html.escape(r["reason"])}</b><br>'
            f'MPNet : <b>{r["score_mpnet"]:.2f}</b><br>E5-base : <b>{r["score_e5"]:.2f}</b><br>'
            f'<span class="meta">{html.escape(r["kind"])}<br>{html.escape(r["section"])}</span></td>'
            f'<td>{html.escape(r["texte"])}{ng_html}'
            f'<div class="meta"><a href="{google_link(r["texte"])}" target="_blank">Google « entre guillemets »</a></div></td>'
            f'<td>{src_html}</td></tr>'
        )

    link_rows = []
    for lk in links_check:
        st_cls = "ok" if lk["ok"] else "ko"
        link_rows.append(
            f'<tr><td>{html.escape(lk["label"])}</td>'
            f'<td class="{st_cls}">{lk["status"] or "ERR"}</td>'
            f'<td><a href="{html.escape(lk["url"])}" target="_blank">{html.escape(lk["url"][:95])}</a></td>'
            f'<td>{html.escape(lk["note"] or (lk["final_url"][:70] if lk["final_url"] != lk["url"] else "OK"))}</td></tr>'
        )

    html_doc = f"""<!doctype html><html lang="fr"><meta charset="utf-8">
<title>Audit maison d'intégrité — Myrte L2</title>
<style>
body{{font-family:system-ui,Segoe UI,Arial,sans-serif;max-width:1280px;margin:1.8rem auto;padding:0 1rem;color:#1f2937}}
h1,h2{{color:#4727a8}}table{{border-collapse:collapse;width:100%;margin:.8rem 0 1.6rem}}
th,td{{border:1px solid #d1d5db;padding:.55rem;vertical-align:top;font-size:.88rem}}
th{{background:#f3f0ff;text-align:left}}.box{{background:#f9fafb;border:1px solid #e5e7eb;padding:1rem;border-radius:8px;margin-bottom:1.2rem}}
.badge{{display:inline-block;background:#ede9fe;color:#4727a8;padding:1px 6px;border-radius:4px;font-size:.76rem;font-weight:600}}
.src{{font-style:italic}}.meta,.ng{{font-size:.78rem;color:#4b5563;margin-top:.35rem}}.ok{{color:#15803d;font-weight:700}}.ko{{color:#b91c1c;font-weight:700}}
</style>
<h1>Audit maison d'intégrité académique — Livrable 2 Myrte</h1>
<div class="box">
<p><b>Unités analysées (lecture directe DOCX) :</b> {len(units)} ({n_phrases} phrases + {n_wins} fenêtres de 2 phrases, Corps + Annexe A).</p>
<p><b>Corpus comparé ({len(source_items)} phrases sources) :</b> {n_abs}/{len(doi_entries)} DOI disponibles (dont <b>{n_oa} textes intégraux Open Access</b> Europe PMC / Unpaywall) + {n_web_ok}/{len(web_entries)} sources web/PDF officielles.</p>
<p><b>Modèles locaux ({html.escape(mode)}) :</b> MPNet multilingue + Multilingual-E5-base + contrôle lexical 5-grammes.</p>
<p><b>Alertes :</b> <span class="ko">{lvl_counts[3]} fortes (rouge)</span> · <b>{lvl_counts[2]} moyennes (jaune)</b> · {lvl_counts[1]} à surveiller (bleu).</p>
<p><b>Santé des liens &amp; QR codes :</b> {links_ok}/{len(links_check)} HTTP &lt; 400 ({len(links_warn)} avertissements/blocages anti-bot).</p>
</div>
<h2>1. Passages signalés</h2>
<table><tr><th style="width:210px">Niveau &amp; Scores</th><th>Passage du mémoire</th><th>Source la plus proche</th></tr>
{''.join(alert_rows) or '<tr><td colspan="3">Aucune phrase au-dessus des seuils.</td></tr>'}
</table>
<h2>2. Contrôle des liens (QR codes Notion/GitHub + 51 références)</h2>
<table><tr><th>Type</th><th>HTTP</th><th>URL</th><th>Statut / Redirection</th></tr>
{''.join(link_rows)}
</table>
</html>"""
    html_path.write_text(html_doc, encoding="utf-8")
    return html_path, json_path


def main() -> None:
    ap = argparse.ArgumentParser(description="Audit maison d'intégrité académique (DOCX, OA full-text, web FR, multi-modèles, liens).")
    ap.add_argument("--docx", type=Path, default=DEFAULT_DOCX)
    ap.add_argument("--out-dir", type=Path, default=DEFAULT_OUT)
    ap.add_argument("--mode", choices=("complet", "rapide"), default="complet")
    ap.add_argument("--hors-ligne", action="store_true")
    ap.add_argument("--email", default="myrte-research-check@epitech-project.org")
    ap.add_argument("--skip-links", action="store_true")
    args = ap.parse_args()

    print(f"[1/4] Extraction directe DOCX : {args.docx.name}")
    units, dois, web_urls, qr_urls = extract_docx_units_and_urls(args.docx)
    print(f"  -> {len(units)} unités ({sum(u['kind']=='phrase' for u in units)} phrases + {sum(u['kind']!='phrase' for u in units)} fenêtres), {len(dois)} DOI, {len(web_urls)} URLs web, {len(qr_urls)} QR.")

    print("[2/4] Acquisition corpus (Open Access texte intégral + résumés + web/PDF FR) ...")
    cache_path = args.out_dir / "corpus_cache_v2.json"
    legacy_path = args.out_dir / "resumes_cache.json"
    corpus = acquire_corpus(dois, web_urls, cache_path, legacy_path, args.email, args.hors_ligne)

    print(f"[3/4] Comparaison multi-modèles ({args.mode}) + n-grammes ...")
    results, source_items = compare_multi_model(units, corpus, args.mode)

    if args.skip_links or args.hors_ligne:
        links_check = []
    else:
        print(f"[4/4] Vérification HTTP de {len(qr_urls) + len(dois) + len(web_urls)} liens & QR codes ...")
        links_check = check_all_links(dois, web_urls, qr_urls)

    html_path, json_path = write_reports(args.out_dir, units, corpus, results, source_items, links_check, args.mode)
    n3 = sum(1 for r in results if r["level"] == 3)
    n2 = sum(1 for r in results if r["level"] == 2)
    n1 = sum(1 for r in results if r["level"] == 1)
    print(f"[OK] Audit terminé : {n3} rouges, {n2} jaunes, {n1} bleues | {len(source_items)} phrases sources.")
    print(f"  HTML : {html_path}")
    print(f"  JSON : {json_path}")


if __name__ == "__main__":
    main()
