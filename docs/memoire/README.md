# Mémoire Epitech — Myrte

**État au 6 novembre 2026.** Ce dossier réunit les sources utiles au mémoire et aux tests. Le code de Myrte demeure dans le dépôt, sur `dev`. Les originaux modifiables des livrables restent sur Google Drive ; les versions conservées ici sont des copies de référence.

## Sujet

**Problématique du livrable 1 :**

> Dans quelle mesure une application numérique peut-elle aider des adultes qui démarrent ou reprennent une activité physique à construire une pratique plus régulière et compatible avec leur quotidien ?

**Approche :** projet, avec MVP fonctionnel et expérimentation auprès d'utilisateurs. Myrte permet de planifier une pratique réaliste, distinguer prévu et réalisé, comprendre les écarts et décider d'ajustements. Pas de prescription sportive ou médicale.

## État et prochaine échéance

| Étape                         | État                                                                                  |
| ----------------------------- | ------------------------------------------------------------------------------------- |
| L1 — note de cadrage          | Rendu le 18/09/2026 ; version Word et copie textuelle archivées ci-dessous            |
| Questionnaire exploratoire    | 19 réponses exploitables ; ne constitue pas un test du MVP                            |
| L2 — littérature et protocole | **Version consolidée prête à relire dans `livrable-2/`** (brouillon v0.70 archivé)    |
| L2 — dépôt Epitech            | **02/12/2026 à 23 h 42**, 15 à 20 pages (`Page 1` à `Page 20` obtenu, 18 p. hors bib) |
| L3 — mi-parcours              | 10/02/2027                                                                            |
| L4 — mémoire final            | 04/07/2027                                                                            |

Le protocole retenu et les points de contrôle se trouvent dans [PROTOCOLE-4-SEMAINES.md](PROTOCOLE-4-SEMAINES.md).

## Accès rapides

- **Suivi dynamique :** [Notion Myrte](https://app.notion.com/p/3e2c433807ab814ea6b6f087961b4450) — tâches, statuts, calendrier et Gantt.
- **Design existant :** [Figma « Myrte — Branding & UX »](https://www.figma.com/design/uQyy7ibRcLwGS6vGiCJPaS) — maquettes et identité visuelle ; revue/validation encore nécessaires.
- **Livrable 1 modifiable :** [Google Drive](https://docs.google.com/document/d/1v70dUrRx84K92DxmQGmXyzd81EFA-mQ7cesqIHCLc7M/edit).
- **Livrable 2 v0.70 modifiable :** [Google Drive](https://docs.google.com/document/d/15VhMJn5o90LICjLyVo4y0ZgECOs4FYbm/edit).
- **Cahier des charges v0.2 :** [Google Drive](https://docs.google.com/document/d/1q1u3whzNT__B5ByR_YRsG49XWK24jKPsNZ1JTssFWQU/edit).
- **Sujet et exigences Epitech v2.9 :** [Google Drive](https://drive.google.com/file/d/1Usi-3W3-6Inns89zerhktEG9maaTPsM8/view).
- **État du code et sources :** [INVENTAIRE.md](INVENTAIRE.md).

## Documents conservés ici

Le sous-dossier `livrable-2/` contient la version révisée et consolidée du Livrable 2 (alignée sur le protocole de 4 semaines et les exigences Epitech) :

- `06 — Livrable 2 — Revue de littérature et protocole méthodologique.docx` : version Word complète et modifiable (18 pages de corps `Page 1` à `Page 18` + 2 pages de bibliographie APA 7 `Page 19` à `Page 20` + 10 pages d'annexes `Annexes · Page 1` à `Page 10`).
- `06 — Livrable 2 — Revue de littérature et protocole méthodologique.pdf` : version PDF de relecture générée depuis Word.
- `Annexes — Protocole méthodologique 4 semaines.docx` : tiré à part opérationnel des annexes méthodologiques (consentement, questionnaires T0 / J14 / T1, grille d'analyse, registre RGPD).
- `SYNTHESE-REVISION-L2.md` : synthèse de l'audit académique de la v0.70, des corrections appliquées et de la conformité Epitech.

Le sous-dossier `references/` conserve les consignes Epitech officielles et les fichiers du Livrable 1 déposé :

- `sujet-memoire-mba2.pdf` : sujet et consignes officielles du mémoire MBA2 Epitech.
- `guide-methodologique-apprenant-mba2.pdf` : guide méthodologique apprenant MBA2 Epitech.
- `05 — Livrable 1 — Note de cadrage.pdf` : version PDF déposée du Livrable 1.
- `05 — Livrable 1 — Note de cadrage.docx` : version Word locale du Livrable 1.

Le sous-dossier `archives/` conserve les documents existants **sans les présenter comme finalisés** :

- `L1-note-de-cadrage-septembre-2026.docx` : Word présent dans Drive.
- `L1-source-Drive-texte.md` : copie textuelle du L1.
- `L2-v0.70-original-septembre-2026.docx` : brouillon historique **8–12 semaines**, à ne pas déposer en l'état.
- `Cahier-des-charges-v0.2-texte.md` : copie de référence d'une spécification volumineuse antérieure à la réduction du MVP.
- `Charte-graphique-v0.2-a-auditer.pdf` : projet de charte, pas validation finale du design.

La « 90 — Annexe facultative — Livrable 2 — v0.70.docx » sur Drive est **identique octet pour octet** au fichier L2 v0.70 récupéré. Elle n'est pas recopiée une seconde fois.

## Archives techniques complémentaires

Les documents de cadrage technique précédents sont regroupés dans [`archives/drive-2026/`](archives/drive-2026/) : consentement, architecture, sécurité, données, RGPD, modèle métier, QA, synthèse UX pré-Figma, catalogue d'issues et scénarios synthétiques. Ce sont des copies textuelles **historiques**, distinctes du code `dev` actuel.

Le document historique [Plan de développement et backlog v0.1](https://docs.google.com/document/d/1gcJ5bB1RVEf3GvecxYhpSt2BeacOAffpvKtEIm2CthA/edit) reste consultable sur Drive mais n'a pas été archivé ici. Son contenu n'est pas requis pour la reprise KISS du mémoire ; les issues GitHub et le code `dev` font foi pour la partie technique.

## Règles de travail

- `dev` : branche d'intégration du code. `main` reste inchangée tant que les validations ne sont pas faites.
- Pas de données réelles de participants, de secrets, de sauvegardes de production ni de clés dans Git.
- Ne pas confondre fichiers **présents** et application **testée et opérationnelle** ; les vérifications locales Supabase, build et E2E restent nécessaires.
- Les modifications de cette consolidation documentaire sont soumises dans une PR vers `dev`, sans fusion automatique.
