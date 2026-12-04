# Dossier Mémoire MBA2 EPITECH — Projet Myrte

**Dernière mise à jour :** 3 décembre 2026  
**Auteur :** Axel Momper (MBA2 — Spécialisation Intelligence Artificielle et Transformation des organisations — EPITECH Nancy)

Ce dossier regroupe l’ensemble des livrables académiques, le cahier des charges fonctionnel et scientifique V2, les annexes méthodologiques et les documents de référence du mémoire **Myrte**.

---

## 1. Problématique et approche méthodologique

> _« Dans quelle mesure une application numérique peut-elle aider des adultes qui démarrent ou reprennent une activité physique à construire une pratique plus régulière et compatible avec leur quotidien ? »_

- **Approche retenue :** **Approche Projet** (§3 du référentiel MBA2 EPITECH), combinant la conception d’un MVP fonctionnel (PWA mobile/desktop `apps/web` + interface d’administration et de suivi scientifique `apps/admin`) et une expérimentation terrain sur **4 semaines continues (`J1 à J28`, plafond 15 participants, inclusions ouvertes jusqu’au 29 mars 2027)**, prolongée par un suivi automatique **tous les 14 jours (`J42, J56…`)** jusqu’au **30 avril 2027** et un micro-formulaire prioritaire d’inactivité (**Volet E**, 30 s après 14 jours sans connexion).
- **Hypothèses évaluées :**
  - **`H1` (hypothèse principale — compréhension et ajustement autonome) :** évaluée à `J28` selon 4 catégories mutuellement exclusives (_cas favorable, cas défavorable, cas mixte, cas non évaluable_, détaillée en §3.2 et Annexe E.2 du Livrable 2).
  - **`H2` (hypothèse secondaire exploratoire — soutien social choisi, sorties locales et défis équilibrés) :** évaluée par mécanisme social (_exposés → utilisateurs effectifs → motivation `D4a`, maintien `D4b`, pression `C4/D4` et liaison à 24h aux séances_, détaillée en §3.3 et Annexe D.2 du Livrable 2).

---

## 2. État des livrables et calendrier officiel EPITECH

| Jalon / Livrable                                                                   | Échéance officielle     | État au 03/12/2026                                                                                           | Fichiers de référence dans ce dossier                                                                                                                                                                                                                                                                            |
| :--------------------------------------------------------------------------------- | :---------------------- | :----------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Livrable 1 — Note de cadrage**                                                   | 18/09/2026 à 23h42      | **Rendu et validé**                                                                                          | [`references/05 — Livrable 1 — Note de cadrage.pdf`](references/05%20—%20Livrable%201%20—%20Note%20de%20cadrage.pdf)                                                                                                                                                                                             |
| **Livrable 2 — Revue de littérature, cadre théorique et protocole méthodologique** | **02/12/2026 à 23h42**  | **Rendu et livré (02–03/12/2026)** (**45 pages PDF** : **22 pages** de corps + 6 figures APA 7 + **18 p. d’annexes A à H** incluant 51 références APA 7, tableau H1 et déclaration IA ; déposé sur EPITECH `D-CPM-900-NCY-9-1-cpm-1`) | [`livrable-2/06 — Livrable 2 — Revue de littérature et protocole méthodologique.pdf`](livrable-2/06%20—%20Livrable%202%20—%20Revue%20de%20littérature%20et%20protocole%20méthodologique.pdf) & [`.docx`](livrable-2/06%20—%20Livrable%202%20—%20Revue%20de%20littérature%20et%20protocole%20méthodologique.docx) |
| **Cahier des Charges Fonctionnel & Scientifique V2**                               | Document projet interne | **Finalisé et aligné à 100 % sur le L2**                                                                     | [`CAHIER-DES-CHARGES-FONCTIONNEL-V2.md`](CAHIER-DES-CHARGES-FONCTIONNEL-V2.md) & [`.docx`](CAHIER-DES-CHARGES-FONCTIONNEL-V2.docx)                                                                                                                                                                               |
| **Livrable 3 — Rapport mi-parcours (25–30 p.)**                                    | **10/02/2027 à 23h42**  | Planifié (V2 finalisée, preuves de recette _By Design_, AIPD consignée avant `J0` et lancement `T0/J0`)      | Suivi sur [Notion Myrte](https://app.notion.com/p/3e2c433807ab814ea6b6f087961b4450)                                                                                                                                                                                                                              |
| **Livrable 4 — Mémoire final & MVP**                                               | **04/07/2027 à 23h42**  | Planifié (20 000–30 000 mots + analyse `J1–J28` et `J42+` + MVP V2 + QR code Notion + Annexe IA)             | Soutenance entre le 03 et le 10/09/2027                                                                                                                                                                                                                                                                          |

---

## 3. Organisation du dossier `docs/memoire/`

- **[`livrable-2/`](livrable-2/) — Dossier officiel du Livrable 2 :**
  - [`06 — Livrable 2 — Revue de littérature et protocole méthodologique.docx`](livrable-2/06%20—%20Livrable%202%20—%20Revue%20de%20littérature%20et%20protocole%20méthodologique.docx) : document Word propre déposé sur EPITECH (**22 pages** de corps `Page 1` à `Page 22` avec marges étroites `1,27 cm` et **6 figures APA 7** dont feuille de route verticale pleine page avec **2 QR codes Notion et GitHub** + **18 pages** d’annexes `Annexes · Page 1` à `Page 18` incluant les 51 références APA 7 en Annexe G et la déclaration d’usage de l’IA générative en Annexe H, soit **45 pages physiques** avec couverture officielle EPITECH A4, sommaire, page de garde et table des annexes).
  - [`06 — Livrable 2 — Revue de littérature et protocole méthodologique.pdf`](livrable-2/06%20—%20Livrable%202%20—%20Revue%20de%20littérature%20et%20protocole%20méthodologique.pdf) : export PDF officiel généré depuis Microsoft Word (45 pages, `0` alerte plagiat sémantique double modèle).
  - [`Annexes — Protocole méthodologique 4 semaines.docx`](livrable-2/Annexes%20—%20Protocole%20méthodologique%204%20semaines.docx) : tiré à part opérationnel des annexes méthodologiques (A à H, 20 pages avec couverture et table).
  - [`SYNTHESE-REVISION-L2.md`](livrable-2/SYNTHESE-REVISION-L2.md) : synthèse complète des évolutions, de l’audit académique et de la conformité EPITECH du Livrable 2.
  - [`FICHE-REVISION-RESTITUTION-L2.md`](livrable-2/FICHE-REVISION-RESTITUTION-L2.md) : fiche de révision et de préparation à la restitution du Livrable 2.
  - [`presentation-l2.html`](livrable-2/presentation-l2.html) & [`presentation-l2-secours.pdf`](livrable-2/presentation-l2-secours.pdf) : support de présentation orale et version PDF de secours.
  - [`ouvrir-maquette-locale.bat`](livrable-2/ouvrir-maquette-locale.bat) : lanceur local rapide de la maquette interactive pendant la démonstration.
- **[`CAHIER-DES-CHARGES-FONCTIONNEL-V2.md`](CAHIER-DES-CHARGES-FONCTIONNEL-V2.md) (et [`.docx`](CAHIER-DES-CHARGES-FONCTIONNEL-V2.docx)) :** spécification fonctionnelle, scientifique, UX, sécurité RLS et RGPD/AIPD de référence pour le développement V2.
- **[`PROTOCOLE-4-SEMAINES.md`](PROTOCOLE-4-SEMAINES.md) :** fiche synthétique du protocole expérimental consolidé.
- **[`INVENTAIRE.md`](INVENTAIRE.md) :** inventaire des ressources connectées (GitHub, Notion, Figma, Google Drive).
- **[`references/`](references/) :** sujet officiel MBA2 EPITECH v2.12 (`memoire-project.pdf`), guide méthodologique v1.9 (`memoire-methodological_guide.pdf`), page de garde officielle (`memoire-cover_page.docx`), gabarit note de cadrage v2.0 (`memoire-scoping_note_template.pdf`) et Livrable 1 déposé (`05 — Livrable 1 — Note de cadrage.pdf` et `.docx`).
- **[`archives/`](archives/) :** versions historiques antérieures conservées pour traçabilité (`L2-v0.70-original-septembre-2026.docx`, `Cahier-des-charges-v0.2-texte.md`, notes pré-Figma d’octobre 2026).
