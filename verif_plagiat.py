#!/usr/bin/env python3
"""
verif_plagiat.py - Contrôle gratuit de « traduction trop fidèle » pour un mémoire.

Ce que fait le script :
  1. Extrait les phrases de ton PDF (pages choisies : corps + annexes rédigées).
  2. Repère tous les DOI cités dans le PDF (bibliographie) et télécharge les
     résumés correspondants (OpenAlex, puis Europe PMC, Semantic Scholar, Crossref).
  3. Compare chaque phrase française à chaque phrase des résumés anglais :
       - similarité sémantique multilingue (détecte une traduction quasi littérale),
       - groupes de 5 mots identiques (détecte un passage anglais recopié).
  4. Produit un rapport HTML trié par niveau de risque, avec pour chaque phrase
     suspecte des liens Google / Google Scholar « entre guillemets » à cliquer.

Installation (une fois) :
    pip install pypdf requests sentence-transformers

Utilisation :
    python verif_plagiat.py Livrable2.pdf --pages 3-21,24-25 --email ton.adresse@mail.com

Options utiles :
    --seuil 0.80          seuil d'alerte (0 à 1), 0.80 par défaut
    --sans-modele         contrôle lexical seul (pas de téléchargement du modèle)
    --hors-ligne          n'utilise que les résumés déjà en cache
Résumés introuvables : colle-les dans resumes_manuels/<doi avec / remplacé par _>.txt
"""

import argparse
import html
import json
import re
import sys
import time
import unicodedata
from pathlib import Path
from urllib.parse import quote, quote_plus

try:
    from pypdf import PdfReader
except ImportError:
    sys.exit("Installe d'abord pypdf :  pip install pypdf")

MODELE = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"
CACHE = Path("resumes_cache.json")
DOSSIER_MANUEL = Path("resumes_manuels")
RAPPORT = Path("rapport_similarite.html")

# --------------------------------------------------------------------------- #
# 1. Lecture du PDF
# --------------------------------------------------------------------------- #

def parse_pages(spec, n_pages):
    """'3-21,24-25' -> [3..21, 24, 25] (numérotation physique du PDF, 1 = première page)."""
    if not spec:
        return list(range(1, n_pages + 1))
    pages = []
    for bloc in spec.split(","):
        bloc = bloc.strip()
        if "-" in bloc:
            a, b = bloc.split("-")
            pages.extend(range(int(a), int(b) + 1))
        elif bloc:
            pages.append(int(bloc))
    return [p for p in pages if 1 <= p <= n_pages]


def texte_pages(reader, pages):
    return {p: reader.pages[p - 1].extract_text() or "" for p in pages}


def extraire_dois(reader):
    """Cherche tous les DOI du document, y compris coupés en fin de ligne."""
    brut = "\n".join((pg.extract_text() or "") for pg in reader.pages)
    # recolle un DOI coupé après un tiret ou un point en fin de ligne
    brut = re.sub(r"(doi\.org/\S*[-./])\s*\n\s*", r"\1", brut)
    dois = re.findall(r"doi\.org/(10\.\d{4,9}/[^\s\"<>]+)", brut)
    propres = []
    for d in dois:
        d = d.rstrip(".,;)")
        if d not in propres:
            propres.append(d)
    return propres


# --------------------------------------------------------------------------- #
# 2. Découpage en phrases
# --------------------------------------------------------------------------- #

ABREVIATIONS = ["et al.", "s. d.", "p.", "pp.", "cf.", "ex.", "art.", "vs.", "env.",
                "min.", "e.g.", "i.e.", "n°", "fig.", "éd.", "vol.", "no."]
LIGNES_PARASITES = re.compile(
    r"^(MYRTE ·.*|.*Page \d+\s*$|Annexes · Page \d+\s*$)", re.IGNORECASE)


ENTETE = re.compile(r"MYRTE\s*·\s*(ANNEXES\s+)?LIVRABLE\s*2\s*·\s*MBA2\s*EPITECH", re.IGNORECASE)


def nettoyer_page(texte):
    texte = ENTETE.sub(" ", texte)
    lignes = [l for l in texte.splitlines() if not LIGNES_PARASITES.match(l.strip())]
    t = "\n".join(lignes)
    t = re.sub(r"-\n(?=\w)", "-", t)      # garde le tiret, recolle la ligne
    t = re.sub(r"\s*\n\s*", " ", t)
    t = re.sub(r"(\w) -(\w)", r"\1-\2", t)  # « méta -analyse » -> « méta-analyse »
    t = re.sub(r"\s{2,}", " ", t)
    return t.strip()


def decouper_phrases(texte):
    protege = texte
    for i, ab in enumerate(ABREVIATIONS):
        protege = re.sub(re.escape(ab), ab.replace(".", f"§{i}§"), protege, flags=re.IGNORECASE)
    morceaux = re.split(r"(?<=[.!?])\s+(?=[A-ZÀ-Ý«\"(\d])|\s+[•▪]\s+|\s+-\s+(?=[A-ZÀ-Ý])", protege)
    phrases = []
    for m in morceaux:
        for i, ab in enumerate(ABREVIATIONS):
            m = m.replace(f"§{i}§", ".")
        m = m.strip(" •-")
        if len(m.split()) >= 8:
            phrases.append(m)
    return phrases


def sans_citations(phrase):
    """Retire les parenthèses de citation (… 2024) pour ne comparer que le propos."""
    return re.sub(r"\([^()]*\b(?:19|20)\d{2}[a-z]?[^()]*\)", " ", phrase)


# --------------------------------------------------------------------------- #
# 3. Récupération des résumés
# --------------------------------------------------------------------------- #

def _get(session, url, **kw):
    for essai in range(3):
        try:
            r = session.get(url, timeout=25, **kw)
            if r.status_code == 429:
                time.sleep(3 * (essai + 1))
                continue
            return r
        except Exception:
            time.sleep(2)
    return None


def via_openalex(s, doi, email):
    r = _get(s, f"https://api.openalex.org/works/https://doi.org/{doi}",
             params={"mailto": email} if email else None)
    if not r or r.status_code != 200:
        return None, None
    j = r.json()
    inv = j.get("abstract_inverted_index")
    if not inv:
        return None, j.get("title")
    pos = {}
    for mot, idx in inv.items():
        for i in idx:
            pos[i] = mot
    return " ".join(pos[i] for i in sorted(pos)), j.get("title")


def via_europepmc(s, doi):
    r = _get(s, "https://www.ebi.ac.uk/europepmc/webservices/rest/search",
             params={"query": f'DOI:"{doi}"', "resultType": "core", "format": "json"})
    if not r or r.status_code != 200:
        return None, None
    res = r.json().get("resultList", {}).get("result", [])
    if not res:
        return None, None
    return res[0].get("abstractText"), res[0].get("title")


def via_semanticscholar(s, doi):
    r = _get(s, f"https://api.semanticscholar.org/graph/v1/paper/DOI:{doi}",
             params={"fields": "title,abstract"})
    if not r or r.status_code != 200:
        return None, None
    j = r.json()
    return j.get("abstract"), j.get("title")


def via_crossref(s, doi, email):
    r = _get(s, f"https://api.crossref.org/works/{quote(doi)}",
             params={"mailto": email} if email else None)
    if not r or r.status_code != 200:
        return None, None
    m = r.json().get("message", {})
    titre = (m.get("title") or [None])[0]
    return m.get("abstract"), titre


def nettoyer_resume(t):
    if not t:
        return None
    t = re.sub(r"<[^>]+>", " ", t)
    t = html.unescape(t)
    t = re.sub(r"\s{2,}", " ", t).strip()
    return t if len(t.split()) >= 30 else None


def recuperer_resumes(dois, email, hors_ligne):
    cache = json.loads(CACHE.read_text(encoding="utf-8")) if CACHE.exists() else {}
    DOSSIER_MANUEL.mkdir(exist_ok=True)
    session = None
    if not hors_ligne:
        import requests
        session = requests.Session()
        session.headers["User-Agent"] = f"verif-plagiat-memoire (mailto:{email or 'inconnu'})"

    for n, doi in enumerate(dois, 1):
        fichier_manuel = DOSSIER_MANUEL / (doi.replace("/", "_") + ".txt")
        if fichier_manuel.exists() and fichier_manuel.read_text(encoding="utf-8").strip():
            cache[doi] = {"titre": cache.get(doi, {}).get("titre") or doi,
                          "resume": fichier_manuel.read_text(encoding="utf-8").strip(),
                          "source": "manuel"}
            continue
        if cache.get(doi, {}).get("resume") or hors_ligne:
            continue
        print(f"  [{n}/{len(dois)}] {doi} ...", end=" ", flush=True)
        titre, resume, source = None, None, None
        for nom, fn in (("OpenAlex", lambda: via_openalex(session, doi, email)),
                        ("Europe PMC", lambda: via_europepmc(session, doi)),
                        ("Semantic Scholar", lambda: via_semanticscholar(session, doi)),
                        ("Crossref", lambda: via_crossref(session, doi, email))):
            res, tit = fn()
            titre = titre or tit
            res = nettoyer_resume(res)
            if res:
                resume, source = res, nom
                break
            time.sleep(0.4)
        cache[doi] = {"titre": titre or doi, "resume": resume, "source": source}
        print(source or "introuvable")
        time.sleep(0.4)

    CACHE.write_text(json.dumps(cache, ensure_ascii=False, indent=1), encoding="utf-8")
    manquants = [d for d in dois if not cache.get(d, {}).get("resume")]
    return cache, manquants


# --------------------------------------------------------------------------- #
# 4. Comparaison
# --------------------------------------------------------------------------- #

def mots(t):
    t = unicodedata.normalize("NFKC", t.lower())
    return re.findall(r"\w+", t)


def ngrams(t, n=5):
    m = mots(t)
    return {" ".join(m[i:i + n]) for i in range(len(m) - n + 1)}


def decouper_resume(t):
    return [p for p in re.split(r"(?<=[.!?])\s+(?=[A-Z])", t) if len(p.split()) >= 6]


def comparer(phrases_fr, phrases_en, sans_modele):
    """Renvoie, pour chaque phrase FR, (meilleur score sémantique, index EN, n-grammes communs)."""
    scores = [(0.0, None)] * len(phrases_fr)
    if not sans_modele and phrases_en:
        from sentence_transformers import SentenceTransformer
        print("Chargement du modèle multilingue (≈ 470 Mo au premier lancement)…")
        modele = SentenceTransformer(MODELE)
        emb_fr = modele.encode([sans_citations(p["texte"]) for p in phrases_fr],
                               normalize_embeddings=True, show_progress_bar=True)
        emb_en = modele.encode([p["texte"] for p in phrases_en],
                               normalize_embeddings=True, show_progress_bar=True)
        sims = emb_fr @ emb_en.T          # similarité cosinus (vecteurs normalisés)
        idx = sims.argmax(axis=1)
        scores = [(float(sims[i, j]), int(j)) for i, j in enumerate(idx)]

    grams_en = [ngrams(p["texte"]) for p in phrases_en]
    resultats = []
    for i, p in enumerate(phrases_fr):
        g = ngrams(p["texte"])
        commun, idx_lex = set(), None
        for j, ge in enumerate(grams_en):
            inter = g & ge
            if len(inter) > len(commun):
                commun, idx_lex = inter, j
        score, idx = scores[i]
        resultats.append({**p, "score": score, "idx_sem": idx,
                          "ngrams": sorted(commun), "idx_lex": idx_lex})
    return resultats


# --------------------------------------------------------------------------- #
# 5. Rapport HTML
# --------------------------------------------------------------------------- #

def niveau(r, seuil):
    if r["ngrams"]:
        return 3, "Mots recopiés à l'identique"
    if r["score"] >= max(seuil + 0.08, 0.88):
        return 3, "Très proche : traduction quasi littérale probable"
    if r["score"] >= seuil:
        return 2, "Proche : reformuler davantage"
    if r["score"] >= seuil - 0.05:
        return 1, "À surveiller"
    return 0, ""


def lien_google_fr(phrase):
    m = sans_citations(phrase).split()
    debut = max(0, len(m) // 2 - 5)
    extrait = " ".join(m[debut:debut + 10]).strip(" ,;:.")
    return f'https://www.google.com/search?q={quote_plus(chr(34) + extrait + chr(34))}'


def lien_scholar_en(phrase_en):
    extrait = " ".join(phrase_en.split()[:12]).strip(" ,;:.")
    return f'https://scholar.google.com/scholar?q={quote_plus(chr(34) + extrait + chr(34))}'


def ecrire_rapport(resultats, phrases_en, cache, manquants, seuil, sans_modele, n_dois):
    lignes = []
    for r in resultats:
        lv, label = niveau(r, seuil)
        r["niveau"], r["label"] = lv, label
    alertes = sorted([r for r in resultats if r["niveau"] > 0],
                     key=lambda r: (-r["niveau"], -r["score"]))
    # liens Google aussi pour les phrases chiffrées non signalées (souvent tirées d'un résumé)
    chiffrees = [r for r in resultats if r["niveau"] == 0
                 and re.search(r"\d", sans_citations(r["texte"]))
                 and re.search(r"et al\.|\b(19|20)\d{2}\b", r["texte"])]

    couleur = {3: "#f8d7da", 2: "#fff3cd", 1: "#e7f1ff"}
    for r in alertes:
        idx = r["idx_lex"] if r["ngrams"] else r["idx_sem"]
        en = phrases_en[idx] if idx is not None else None
        src = ""
        if en:
            info = cache[en["doi"]]
            src = (f'<div class="src">{html.escape(en["texte"])}</div>'
                   f'<div class="ref">→ {html.escape(info["titre"] or en["doi"])} · '
                   f'<a href="https://doi.org/{html.escape(en["doi"])}" target="_blank">doi:{html.escape(en["doi"])}</a> · '
                   f'<a href="{lien_scholar_en(en["texte"])}" target="_blank">Scholar</a></div>')
        ng = (f'<div class="ng">Groupes identiques : {html.escape(" | ".join(r["ngrams"][:5]))}</div>'
              if r["ngrams"] else "")
        lignes.append(
            f'<tr style="background:{couleur[r["niveau"]]}"><td><b>{r["label"]}</b><br>'
            f'score {r["score"]:.2f}<br>p. {r["page"]} PDF</td>'
            f'<td>{html.escape(r["texte"])}{ng}<div class="lnk"><a href="{lien_google_fr(r["texte"])}" '
            f'target="_blank">Google « entre guillemets »</a></div></td><td>{src}</td></tr>')

    lignes_chiffrees = "".join(
        f'<li>p. {r["page"]} — {html.escape(r["texte"][:140])}… '
        f'<a href="{lien_google_fr(r["texte"])}" target="_blank">Google</a></li>'
        for r in chiffrees)

    manq = "".join(f"<li>{html.escape(d)} → <code>resumes_manuels/{html.escape(d.replace('/', '_'))}.txt</code></li>"
                   for d in manquants)
    mode = "lexical seul (sans modèle)" if sans_modele else f"sémantique multilingue + lexical, seuil {seuil:.2f}"
    doc = f"""<!doctype html><html lang="fr"><meta charset="utf-8">
<title>Rapport de similarité</title>
<style>
body{{font-family:system-ui,Arial,sans-serif;max-width:1200px;margin:2rem auto;padding:0 1rem;color:#222}}
table{{border-collapse:collapse;width:100%}}td{{border:1px solid #ccc;padding:.6rem;vertical-align:top;font-size:.92rem}}
td:first-child{{width:150px}}.src{{font-style:italic}}.ref,.ng,.lnk{{font-size:.8rem;margin-top:.4rem;color:#555}}
.box{{background:#f6f6f6;padding:1rem;border-radius:8px}}
</style>
<h1>Rapport de similarité avec les résumés des sources</h1>
<div class="box">
<p><b>{len(resultats)}</b> phrases analysées · <b>{n_dois - len(manquants)}/{n_dois}</b> résumés récupérés · mode : {mode}.</p>
<p><b>{sum(r['niveau']==3 for r in resultats)}</b> alertes fortes ·
<b>{sum(r['niveau']==2 for r in resultats)}</b> alertes moyennes ·
<b>{sum(r['niveau']==1 for r in resultats)}</b> à surveiller.</p>
<p><b>Comment lire :</b> un score élevé signifie que ta phrase dit la même chose <i>dans le même ordre</i>
qu'une phrase d'un résumé. Résumer fidèlement un résultat chiffré donne naturellement un score moyen :
ce n'est pas du plagiat si la source est citée et si la structure de ta phrase est la tienne.
Reformule surtout les alertes fortes (ordre des idées et tournures calqués). Ce contrôle ne couvre que les
résumés des articles à DOI, pas les textes intégraux ni le web : clique les liens Google pour le reste.</p>
</div>
<h2>Phrases signalées</h2>
<table><tr><th>Niveau</th><th>Ta phrase</th><th>Phrase la plus proche dans un résumé</th></tr>
{''.join(lignes) or '<tr><td colspan=3>Aucune phrase au-dessus du seuil.</td></tr>'}
</table>
<h2>Phrases chiffrées non signalées (vérification Google rapide)</h2>
<ul>{lignes_chiffrees}</ul>
<h2>Résumés introuvables ({len(manquants)})</h2>
<p>Colle le résumé (copié depuis la page de l'article) dans le fichier indiqué, puis relance le script.</p>
<ul>{manq or '<li>Aucun</li>'}</ul>
</html>"""
    RAPPORT.write_text(doc, encoding="utf-8")


# --------------------------------------------------------------------------- #

def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("pdf")
    ap.add_argument("--pages", help="pages PDF à analyser, ex. 3-21,24-25 (défaut : toutes)")
    ap.add_argument("--email", help="ton e-mail (accès prioritaire OpenAlex/Crossref)")
    ap.add_argument("--seuil", type=float, default=0.80)
    ap.add_argument("--sans-modele", action="store_true")
    ap.add_argument("--hors-ligne", action="store_true")
    a = ap.parse_args()

    reader = PdfReader(a.pdf)
    pages = parse_pages(a.pages, len(reader.pages))
    phrases_fr = []
    for p, t in texte_pages(reader, pages).items():
        for ph in decouper_phrases(nettoyer_page(t)):
            phrases_fr.append({"page": p, "texte": ph})
    dois = extraire_dois(reader)
    print(f"{len(phrases_fr)} phrases extraites, {len(dois)} DOI trouvés.")

    cache, manquants = recuperer_resumes(dois, a.email, a.hors_ligne)
    phrases_en = [{"doi": d, "texte": s}
                  for d in dois if cache.get(d, {}).get("resume")
                  for s in decouper_resume(cache[d]["resume"])]
    print(f"{len(dois) - len(manquants)}/{len(dois)} résumés disponibles ({len(phrases_en)} phrases).")

    resultats = comparer(phrases_fr, phrases_en, a.sans_modele)
    ecrire_rapport(resultats, phrases_en, cache, manquants, a.seuil, a.sans_modele, len(dois))
    print(f"Rapport écrit : {RAPPORT.resolve()}")


if __name__ == "__main__":
    main()
