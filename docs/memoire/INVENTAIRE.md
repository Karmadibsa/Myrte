# Inventaire de reprise — 6 novembre 2026

## GitHub

**Dépôt :** [Karmadibsa/Myrte](https://github.com/Karmadibsa/Myrte) (privé).

- `main` : branche volontairement minimale (README).
- `dev` : code WIP du MVP React/TypeScript/Vite, applications web et admin, Supabase, migrations/RLS/RPC, PWA, tests et documentation.
- **Dernier commit vérifié de `dev` :** `d6cf92700f307971514095311b39f6affd0516b2` (21/10/2026).
- [PR #11](https://github.com/Karmadibsa/Myrte/pull/11) : intégration du MVP de `dev` vers `main`, encore en brouillon ; ne pas fusionner sans validation locale.
- Les scripts de test et le code ne prouvent pas à eux seuls un fonctionnement complet. Vérifier les gates détaillées dans [LOCAL-GATE.md](../../docs/development/LOCAL-GATE.md) du dépôt et les commandes du README technique.

**À ne pas confondre :** [Karmadibsa/Memoire](https://github.com/Karmadibsa/Memoire) contient un ancien projet de copilote TDAH. Ce n'est pas le dépôt documentaire courant de Myrte.

## Figma — fichier réel vérifié

**[Myrte — Branding & UX](https://www.figma.com/design/uQyy7ibRcLwGS6vGiCJPaS)**

Pages identifiées directement dans le fichier :

- `00 — Brand V1` : identité, logo de travail A1 Germination, palette et typographies ;
- `01 — Foundations` et `02 — Components` : base UI ;
- `03 — Product Map & IA` : structure du produit ;
- `04 — Mobile — Core`, `05 — Mobile — Onboarding`, `06 — Mobile — Session`, `07 — Mobile — Supporting` : maquettes mobiles ;
- `08 — Desktop` et `09 — Responsive & UX Rules` : variantes et règles ;
- `10 — Prototype` : plan de prototypage, **pas preuve que les liens interactifs soient terminés** ;
- `90 — Logo explorations` : pistes de marque.

**Les maquettes Figma ne sont pas des fichiers de code dans `dev`.** Les écrans du code restent décrits comme neutres en attendant une revue UX/DA. Le lien Figma est conservé ici pour le rapprochement ultérieur. Ne pas modifier Figma sur la seule base du protocole académique.

## Drive et livrables

- [L1 source Google Docs](https://docs.google.com/document/d/1v70dUrRx84K92DxmQGmXyzd81EFA-mQ7cesqIHCLc7M/edit) : note de cadrage de Myrte, remise en septembre 2026.
- [L2 v0.70 source Word](https://docs.google.com/document/d/15VhMJn5o90LICjLyVo4y0ZgECOs4FYbm/edit) : **brouillon de septembre**. Le protocole y prévoit encore 8–12 semaines, ~10 personnes et une expérimentation sociale H2 plus lourde.
- [Cahier des charges fonctionnel v0.2](https://docs.google.com/document/d/1q1u3whzNT__B5ByR_YRsG49XWK24jKPsNZ1JTssFWQU/edit) : ancien cadrage large ; archive textuelle enregistrée ici.
- [Charte graphique v0.2](https://drive.google.com/file/d/1rTYzn2DR2s4C7SGvCmSVdu6nwtQQYcKO/view) : base à auditer, copie PDF enregistrée ici.
- [Consentement et confidentialité — brouillon](https://docs.google.com/document/d/11sQI-TfVcoCQEw4IRLuHhQs-sVRHYr_5XhVv46aPoXQ/edit) : réviser les dates, conditions et finalités avant test.
- [Documentation technique et backlog](https://docs.google.com/document/d/1gcJ5bB1RVEf3GvecxYhpSt2BeacOAffpvKtEIm2CthA/edit) : historique, ne remplace pas l'état du code.
- [Dossier Epitech sur Drive](https://drive.google.com/drive/folders/1GgVER27N9d62gPtnImXNnY40yX-hNhDT) : ensemble des sources.
- [Notion Myrte](https://app.notion.com/p/3e2c433807ab814ea6b6f087961b4450) : tableau de bord vivant, Gantt, tâches et échéances.

## Contrôles avant le livrable 2

1. Harmoniser le texte et les annexes du L2 sur **4 semaines et au moins 5 participants**, selon le protocole central.
2. Recentrer la démonstration sur la compréhension et l'ajustement ; le Cercle social devient exploratoire.
3. Vérifier chaque référence bibliographique, les citations, les 15–20 pages et les consignes de présentation Epitech.
4. Décrire honnêtement l'état réel de l'application, sans qualifier WIP de « MVP validé ».
5. Conserver Notion comme tableau de suivi ; éviter de dupliquer les tâches en Markdown statique.

## Limite de l'inventaire

Les fichiers exclusivement présents sur le PC Windows et les changements locaux Git non poussés **ne sont pas accessibles à cet inventaire distant**. Il faudra comparer localement `git status`, `git branch -vv` et les dossiers de travail avant d'affirmer que toute la production locale est sauvegardée. Aucun fichier local non connecté n'a été supprimé, fusionné ou transféré.
