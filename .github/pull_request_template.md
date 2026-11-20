## 1. Résumé des modifications

- **Issue(s) liée(s) :** Closes #
- **Section(s) du Cahier des Charges V2 couverte(s) :** 
- **Branche cible :** `dev` *(Rappel : aucun merge direct sur `main` hors PR de promotion `dev -> main` validée)*

---

## 2. Changements principaux

- 

---

## 3. Checklist de conformité (10 Règles UX/UI & 5 Principes *By Design*)

- [ ] **Architecture & Divulgation progressive (3 niveaux) :** L'écran présente 3 à 5 indicateurs clés au Niveau 1, un seul bouton primaire par zone, et déporte les détails aux Niveaux 2 (tiroir) et 3 (*« Comprendre / Le saviez-vous ? »*).
- [ ] **Design System (10 Règles UX/UI) :** Hiérarchie typographique (`28/20/15/13 px` + `tabular-nums`), échelle d'espacement `4/8 px`, couleurs sémantiques toujours associées à une **icône vectorielle SVG + libellé explicite**, **zéro émoji Unicode** dans l'interface.
- [ ] **Responsive & Thèmes :** Vérifié en **Vue Mobile (`390×844`)** et **Vue Ordinateur (`Desktop`)**, en thème **Clair** et **Sombre**, avec transitions respectant `prefers-reduced-motion`.
- [ ] **Accessibilité (`Accessibility by Design`) :** Contrastes WCAG $\ge 4,5:1$, cibles tactiles $\ge 44 \times 44\text{ px}$, navigation clavier (`Tab`, `Entrée`, `Échap`) et attributs `aria-*` vérifiés.
- [ ] **Confidentialité & Sécurité (`Privacy & Security by Design`) :** Aucune donnée réelle de participant dans le code/tests (uniquement le jeu fictif *Cercle d'Axel* ou `PTESTxx`), aucune capture de contenu privé dans le module *« Bug ou idée ? »*, et politiques RLS testées sous `pgTAP` si la base est modifiée.
- [ ] **Vérifications techniques exécutées :** `node scripts/static-audit.mjs` / `pnpm check` OK.
