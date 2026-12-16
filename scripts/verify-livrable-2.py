"""Contrôle automatisé du Livrable 2 (Word) et export des blocs anti-plagiat.

Vérifie les deux fichiers Word du Livrable 2 (métadonnées auteur, absence
de chaînes interdites dont '§', marges officielles, 51 références APA 7,
6 figures, signets, lien DOI corrigé, uniformité des tableaux) puis découpe
le corps du Livrable 2 en fichiers texte <= 9 500 caractères (DupliChecker).
"""

import argparse
import os
import pathlib
import re
import tempfile
import xml.etree.ElementTree as ET
import zipfile

ROOT = pathlib.Path(__file__).resolve().parent.parent
L2_DOCX = ROOT / "docs/memoire/livrable-2/06 — Livrable 2 — Revue de littérature et protocole méthodologique.docx"
ANNEX_DOCX = ROOT / "docs/memoire/livrable-2/Annexes — Protocole méthodologique 4 semaines.docx"
COVER_DOCX = ROOT / "docs/memoire/references/memoire-cover_page.docx"

W_NS = "http://schemas.openxmlformats.org/wordprocessingml/2006/main"
DC_NS = "http://purl.org/dc/elements/1.1/"
CP_NS = "http://schemas.openxmlformats.org/package/2006/metadata/core-properties"
R_ID = "{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"

FORBIDDEN_TOKENS = (
    "Erreur",
    "Signet",
    "Executive M.Sc.",
    "Manager Architecte",
    "10.1177/0963721417695459",
    "au plus tôt",
    "catégories 1 à 3",
    "Codex 6.2 Sol",
    "§",
)

REQUIRED_TOKENS = (
    "30 avril 2027",
    "Gemini 4 Neon",
    "Opus 5.5",
    "GPT-6.2 Sol",
    "WP 248",
    "2016/679",
    "première des deux échéances",
    "favorables, défavorables et mixtes",
)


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


def extract_body_paragraphs(doc: ET.Element) -> list[str]:
    body = doc.find(wtag("body"))
    assert body is not None
    children = list(body)
    sec1_idx = next(
        i for i, ch in enumerate(children)
        if ch.tag == wtag("p") and p_style(ch) == "Titre1" and p_text(ch).strip().startswith("1. Introduction")
    )
    ann_idx = next(
        i for i, ch in enumerate(children)
        if ch.tag == wtag("p") and p_text(ch).strip().startswith("ANNEXES MÉTHODOLOGIQUES")
    )

    paras: list[str] = []
    for ch in children[sec1_idx:ann_idx]:
        if ch.tag == wtag("p"):
            txt = re.sub(r"\s+", " ", p_text(ch)).strip()
            if txt:
                paras.append(txt)
        elif ch.tag == wtag("tbl"):
            for tr in ch.findall(f".//{wtag('tr')}"):
                cells = [re.sub(r"\s+", " ", p_text(tc)).strip() for tc in tr.findall(f"./{wtag('tc')}")]
                row_txt = " — ".join(c for c in cells if c)
                if row_txt:
                    paras.append(row_txt)
    return paras


def write_plagiarism_blocs(
    paras: list[str],
    out_dir: pathlib.Path,
    max_chars: int = 9500,
    max_words: int = 0,
) -> list[tuple[pathlib.Path, int, int]]:
    """Split body paragraphs into DupliChecker-compatible blocks (max_chars / optional max_words)."""
    if out_dir.exists():
        for old in out_dir.glob("bloc-*.txt"):
            old.unlink()
    out_dir.mkdir(parents=True, exist_ok=True)

    chunks: list[list[str]] = []
    cur: list[str] = []
    cur_chars = 0
    cur_words = 0

    for p in paras:
        sep = 2 if cur else 0
        p_chars = len(p) + sep
        p_words = len(p.split())
        exceeds_chars = max_chars > 0 and cur_chars + p_chars > max_chars
        exceeds_words = max_words > 0 and cur_words + p_words > max_words
        if cur and (exceeds_chars or exceeds_words):
            chunks.append(cur)
            cur = [p]
            cur_chars = len(p)
            cur_words = p_words
        else:
            cur.append(p)
            cur_chars += p_chars
            cur_words += p_words
    if cur:
        chunks.append(cur)

    written: list[tuple[pathlib.Path, int, int]] = []
    for idx, ch_paras in enumerate(chunks, start=1):
        out_path = out_dir / f"bloc-{idx:02d}.txt"
        content = "\n\n".join(ch_paras) + "\n"
        out_path.write_text(content, encoding="utf-8")
        cc = len(content)
        wc = len(content.split())
        if max_chars > 0 and cc > max_chars + 1:
            raise AssertionError(f"{out_path.name} dépasse {max_chars} caractères ({cc})")
        if max_words > 0 and wc > max_words:
            raise AssertionError(f"{out_path.name} dépasse {max_words} mots ({wc})")
        written.append((out_path, cc, wc))
    return written


def count_apa_refs(doc: ET.Element) -> int:
    body = doc.find(wtag("body"))
    assert body is not None
    children = list(body)
    ann_g_idx = max(
        i for i, ch in enumerate(children)
        if ch.tag == wtag("p") and p_text(ch).strip().startswith("G. Références bibliographiques")
    )
    ann_h_candidates = [
        i for i, ch in enumerate(children)
        if i > ann_g_idx and ch.tag == wtag("p") and p_text(ch).strip().startswith("H. Déclaration d’usage")
    ]
    end_idx = ann_h_candidates[0] if ann_h_candidates else len(children)
    count = 0
    for ch in children[ann_g_idx + 1:end_idx]:
        if ch.tag != wtag("p"):
            continue
        txt = p_text(ch).strip()
        if not txt or txt.startswith("Cette annexe rassemble l’intégralité"):
            continue
        count += 1
    return count


def audit_docx(path: pathlib.Path, expected_cover_margins: dict[str, str] | None) -> dict:
    assert path.exists(), f"Fichier introuvable : {path}"
    with zipfile.ZipFile(path, "r") as zf:
        doc = ET.fromstring(zf.read("word/document.xml"))
        core = ET.fromstring(zf.read("docProps/core.xml"))
        all_xml_text = ""
        for name in zf.namelist():
            if name.startswith("word/") and name.endswith(".xml"):
                root = ET.fromstring(zf.read(name))
                all_xml_text += "\n" + "".join(root.itertext())
        media = sorted(n for n in zf.namelist() if n.startswith("word/media/"))
        rels_xml = zf.read("word/_rels/document.xml.rels").decode("utf-8")

    creator = core.findtext(f".//{{{DC_NS}}}creator")
    last_mod = core.findtext(f".//{{{CP_NS}}}lastModifiedBy")
    assert creator == "Axel Momper" and last_mod == "Axel Momper", f"Métadonnées core.xml invalides sur {path.name}: {(creator, last_mod)}"

    forbidden = {tok: len(re.findall(re.escape(tok), all_xml_text)) for tok in FORBIDDEN_TOKENS}
    assert all(v == 0 for v in forbidden.values()), f"Chaînes interdites détectées dans {path.name}: {forbidden}"

    assert "10.1177/0963721416686212" in all_xml_text and "10.1177/0963721416686212" in rels_xml, f"DOI Inagaki corrigé manquant dans {path.name}"
    assert "10.1177/0963721417695459" not in rels_xml, f"Ancien DOI Inagaki encore présent dans rels de {path.name}"
    bookmarks = {b.attrib.get(wtag("name")) for b in doc.findall(f".//{wtag('bookmarkStart')}")}
    assert "AnnH" in bookmarks, f"Signet AnnH manquant dans {path.name}"

    fig3_anchors = [hl.attrib.get(wtag("anchor")) for hl in doc.findall(f".//{wtag('hyperlink')}") if hl.attrib.get(wtag("anchor"))]

    body_el = doc.find(wtag("body"))
    assert body_el is not None
    uniform_tables = 0
    for tbl_idx, tbl in enumerate(body_el.findall(f"./{wtag('tbl')}")):
        tbl_txt = "".join(tbl.itertext()).strip()
        if tbl_txt.startswith(("Où trouver ces codes ?", "Outil et version", "Affirmation sur l’honneur")):
            continue
        rows = tbl.findall(f"./{wtag('tr')}")
        if len(rows) < 2:
            continue
        body_szs = set()
        for tr in rows[1:]:
            for r in tr.findall(f".//{wtag('r')}"):
                if not "".join(t.text or "" for t in r.findall(f".//{wtag('t')}")).strip():
                    continue
                rpr = r.find(wtag("rPr"))
                sz_el = rpr.find(wtag("sz")) if rpr is not None else None
                body_szs.add(sz_el.attrib.get(wtag("val")) if sz_el is not None else "DEFAULT")
        assert len(body_szs) == 1, f"Tailles de police hétérogènes dans tableau #{tbl_idx} de {path.name}: {sorted(body_szs)}"
        uniform_tables += 1

    for req_tok in REQUIRED_TOKENS:
        assert req_tok in all_xml_text, f"Expression requise manquante ({req_tok!r}) dans {path.name}"

    margins: list[dict[str, str]] = []
    for sp in doc.findall(f".//{wtag('sectPr')}"):
        pg_mar = sp.find(wtag("pgMar"))
        assert pg_mar is not None
        margins.append({k.split("}")[-1]: pg_mar.attrib[k] for k in pg_mar.attrib})

    if expected_cover_margins:
        for k, v in expected_cover_margins.items():
            assert margins[0][k] == v, f"{path.name} section 0 marge {k}={margins[0][k]} != {v}"
        for idx, m in enumerate(margins[1:], start=1):
            for side in ("top", "right", "bottom", "left"):
                assert m[side] == "720", f"{path.name} section {idx} marge {side}={m[side]} != 720"
    else:
        for idx, m in enumerate(margins):
            for side in ("top", "right", "bottom", "left"):
                assert m[side] == "720", f"{path.name} section {idx} marge {side}={m[side]} != 720"

    return {
        "creator": creator,
        "lastModifiedBy": last_mod,
        "forbidden": forbidden,
        "margins": margins,
        "media": media,
        "apa_refs": count_apa_refs(doc),
        "internal_links": len(fig3_anchors),
        "uniform_tables": uniform_tables,
        "doc": doc,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Audit du Livrable 2 (Word) et export des blocs anti-plagiat.")
    default_out = pathlib.Path(os.environ.get("TEMP", tempfile.gettempdir())) / "myrte-plagiat-blocs"
    parser.add_argument("--out", type=pathlib.Path, default=default_out, help="Dossier de sortie des fichiers bloc-XX.txt")
    parser.add_argument("--max-chars", type=int, default=9500, help="Nombre maximal de caractères par bloc (défaut : 9500)")
    parser.add_argument("--max-words", type=int, default=0, help="Nombre maximal de mots par bloc (0 = sans limite, défaut : 0)")
    parser.add_argument("--no-pause", action="store_true", help="Ignoré ici, utilisé par le lanceur .bat")
    args = parser.parse_args()

    l2_audit = audit_docx(L2_DOCX, {"top": "1440", "right": "1440", "bottom": "1440", "left": "1440"})
    ann_audit = audit_docx(ANNEX_DOCX, None)

    if COVER_DOCX.exists():
        with zipfile.ZipFile(COVER_DOCX, "r") as zc, zipfile.ZipFile(L2_DOCX, "r") as zl:
            l2_doc = ET.fromstring(zl.read("word/document.xml"))
            l2_rels = ET.fromstring(zl.read("word/_rels/document.xml.rels"))
            l2_rmap = {el.attrib["Id"]: el.attrib["Target"] for el in l2_rels}
            sect0 = l2_doc.findall(f".//{wtag('sectPr')}")[0]
            ftr_ref = sect0.find(wtag("footerReference"))
            assert ftr_ref is not None
            s0_ftr_target = f"word/{l2_rmap[ftr_ref.attrib[R_ID]]}"
            ref_ftr = ET.fromstring(zc.read("word/footer1.xml"))
            l2_ftr = ET.fromstring(zl.read(s0_ftr_target))
        assert "".join(ref_ftr.itertext()).strip() == "".join(l2_ftr.itertext()).strip()

    assert l2_audit["apa_refs"] == 51, f"Références APA 7 L2 = {l2_audit['apa_refs']} != 51"
    assert ann_audit["apa_refs"] == 51, f"Références APA 7 Annexes = {ann_audit['apa_refs']} != 51"
    assert len(l2_audit["media"]) == 6, f"6 images attendues dans L2, trouvé {len(l2_audit['media'])}"

    paras = extract_body_paragraphs(l2_audit["doc"])
    written = write_plagiarism_blocs(paras, args.out, max_chars=args.max_chars, max_words=args.max_words)
    total_chars = sum(cc for _, cc, _ in written)
    total_words = sum(wc for _, _, wc in written)

    print("=== CONTROLE LIVRABLE 2 : TOUT EST CONFORME ===")
    print(f"- Auteur / Dernier modificateur L2   : {l2_audit['creator']} / {l2_audit['lastModifiedBy']}")
    print(f"- Auteur / Dernier modificateur Ann. : {ann_audit['creator']} / {ann_audit['lastModifiedBy']}")
    print(f"- Chaînes interdites (§, Erreur, etc.) : 0 occurrence dans les 2 documents")
    print(f"- Marges couverture / corps & annexes : 2,54 cm (1440 twips) / 1,27 cm (720 twips)")
    print(f"- Figures embarquées dans le L2       : {len(l2_audit['media'])} images")
    print(f"- Signet AnnH (Déclaration IA)        : OK ({len(l2_audit['margins'])} sections)")
    print(f"- Tableaux à police uniforme          : {l2_audit['uniform_tables']} (L2) / {ann_audit['uniform_tables']} (Annexes)")
    print(f"- Références APA 7 en Annexe G        : {l2_audit['apa_refs']} (L2) / {ann_audit['apa_refs']} (Annexes)")
    print("")
    print(f"=== BLOCS ANTI-PLAGIAT EXPORTES ({len(written)} fichiers, {total_chars} caractères, {total_words} mots) ===")
    print(f"Dossier : {args.out}")
    for path, cc, wc in written:
        print(f"  - {path.name} : {cc} caractères / {wc} mots")


if __name__ == "__main__":
    main()
