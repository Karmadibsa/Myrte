# Kit d’envoi & de suivi des pré-testeurs — Myrte Prototype V2

Ce kit rassemble tout le nécessaire pour déployer la maquette HTML/React interactive sur Netlify, collecter les retours visuels (« Bug ou idée ? ») et les réponses au questionnaire guidé (« Donner mon avis »), puis synthétiser les itérations pour le **Livrable 3 EPITECH MBA2**.

---

## 1. Checklist de déploiement Netlify & alertes e-mail (5 min)

### A. Créer le site Netlify depuis le dépôt GitHub `main`

1. Connectez-vous sur Netlify → **Add new site** → **Import an existing project** → sélectionnez votre dépôt GitHub (`Karmadibsa/Myrte`), branche **`main`**.
2. Configurer le build (conforme à `netlify.prototype.toml`) :
   - **Base directory** : _(laisser vide / racine du dépôt)_
   - **Build command** : `pnpm install --frozen-lockfile && pnpm --filter @myrte/prototype build`
   - **Publish directory** : `apps/prototype/dist`
3. Déployer le site et noter l’URL finale (ex. `https://myrte-prototype-v2.netlify.app`), ou renommer le sous-domaine dans **Site configuration → Domain management**.

### B. Activer Netlify Forms & les notifications e-mail

1. Aller dans **Project configuration → Forms** (ou **Forms** dans le menu latéral) → cliquer sur **Enable form detection** si ce n’est pas encore activé, puis relancer un déploiement (**Trigger deploy**) si nécessaire.
2. Vérifier que **2 formulaires** sont détectés automatiquement depuis `apps/prototype/dist/index.html` :
   - **`myrte-feedback`** : retours visuels du sélecteur **« Bug ou idée ? »** (`feedback_type`, `title`, `description`, `details`, `severity`, `tester_name`, `target_screen`, `target_type`, `target_label`, `viewport_mode`, `theme`, `persona`, `app_version`).
   - **`myrte-prototype-avis`** : réponses au questionnaire guidé **« Donner mon avis (3 min) »** (`tester_name`, `tester_circle`, `device_used`, `clarity_score`, `plan_b_score`, `sankey_readability`, `disclosure_useful`, `social_preferences`, `must_keep_p0`, `to_simplify_p1`, `beta_interest`, `free_comment`, `app_version`).
3. Aller dans **Project configuration → Notifications → Form submission notifications → Add notification → Email notification** :
   - Créer une alerte e-mail pour **`myrte-feedback`** vers votre adresse personnelle.
   - Créer une alerte e-mail pour **`myrte-prototype-avis`** vers votre adresse personnelle.
4. Faire un test réel depuis votre smartphone sur `[LIEN_NETLIFY_MAQUETTE]` (1 retour « Bug ou idée ? » + 1 avis « Donner mon avis ») et vérifier la réception dans Netlify Forms et par e-mail avant d’envoyer au groupe.

---

## 2. E-mail prêt à envoyer aux pré-testeurs (parcours guidé 5 min)

**Objet suggéré :** `[Myrte] Tester la maquette interactive avant le lancement (5 min sur téléphone ou PC)`

> Bonjour [Prénom],
>
> Comme je t’en avais parlé, j’avance sur **Myrte**, l’application que je développe dans le cadre de mon projet de fin d’études (MBA2 EPITECH) pour aider chacun à garder un rythme sportif régulier malgré les imprévus du quotidien (fatigue, horaires décalés, météo), sans classement culpabilisant.
>
> Avant de brancher la version définitive en janvier, j’ai préparé une **maquette interactive V2** (avec des données fictives réalistes) pour vérifier que tout est simple, clair et motivant sur téléphone comme sur ordinateur :
>
> **[LIEN_NETLIFY_MAQUETTE]**
>
> **Aucun compte à créer** : tu peux cliquer partout sans rien casser (tout reste dans ton navigateur).
>
> ### Ce qui m’aiderait vraiment en 5 minutes :
>
> 1. **Regarde rapidement la page d’accueil**, puis clique sur **« Explorer la démo interactive »** (ou **« Tester en Vue Smartphone »** si tu es sur PC).
> 2. **Dans l’onglet « Aujourd’hui »** : essaie de valider une séance, ou d’activer le **Plan de secours (Plan B)** en 1 clic.
> 3. **Jette un œil aux onglets « Cercle » et « Bilan »** (tu peux changer de profil fictif tout en haut entre Axel, Prisca et Stéphane).
> 4. **Si un bouton n’est pas clair, qu’un texte te gêne ou que tu as une idée** : clique sur **« Bug ou idée ? »** tout en haut, touche l’élément concerné (2 fois sur téléphone ou via « Choisir cet élément »), et envoie ta remarque directement !
> 5. **À la fin (3 min max)** : clique sur **« Donner mon avis »** pour répondre aux 8 courtes questions — et dis-moi si tu veux recevoir le lien de la vraie version bêta en janvier.
>
> Un immense merci pour ton coup d’œil critique : plus tes retours sont directs (même négatifs !), plus l’app sera réussie.
>
> À bientôt,
> Axel

---

## 3. Message court prêt à envoyer (WhatsApp / SMS)

> Salut [Prénom] ! J’ai enfin mis en ligne la **maquette interactive V2 de Myrte** (mon app sport anti-culpabilité pour mon mémoire) : [LIEN_NETLIFY_MAQUETTE]
> Pas besoin de créer de compte : en **5 min sur ton téléphone**, tu peux tester « Valider / Plan de secours » dans _Aujourd’hui_, jeter un œil à _Cercle_ et _Bilan_, puis cliquer en haut sur **« Bug ou idée ? »** (tu pointes directement un élément) et **« Donner mon avis »** (8 petites questions). Dis-moi ce qui te paraît évident… ou confus ! Merci d’avance

---

## 4. Suivi de la cohorte pré-testeurs (Itération 1 → Itération 2)

> Note : ce tableau reste anonymisé dans le dépôt public (prénoms uniquement, aucune coordonnée ni donnée personnelle).

| Cercle                    | Profils cibles (vague 1)                                                                  | Lien envoyé | Test effectué | Avis guidé (`myrte-prototype-avis`) | Retours « Bug ou idée ? » (`myrte-feedback`) | Partant bêta J0 ? |
| ------------------------- | ----------------------------------------------------------------------------------------- | ----------- | ------------- | ----------------------------------- | -------------------------------------------- | ----------------- |
| **Famille & Proches**     | Prisca, Marie, William, Vincent, Samuel, Gérôme, Matis, Florian, Océane, Mathieu, Maellia | [ ]         | [ ]           | [ ]                                 | [ ]                                          | [ ]               |
| **Collègues & Conjoints** | Stéphane (+ conjointe), Thomas (+ conjointe), Maxime                                      | [ ]         | [ ]           | [ ]                                 | [ ]                                          | [ ]               |
| **Communauté locale**     | Contacts club Lun&Run _(optionnel selon disponibilité)_                                   | [ ]         | [ ]           | [ ]                                 | [ ]                                          | [ ]               |

---

## 5. Grille de triage des retours reçus (`P0` / `P1` / `P2`)

À utiliser avant de lancer l’**Itération 2 (Janvier 2027 — App connectée Supabase / PWA)** et pour documenter la démarche dans le **Livrable 3 EPITECH** :

| Priorité                              | Critère de décision                                                                                                                                 | Exemples typiques                                                                                      | Action attendue avant J0                                                                       |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- |
| **P0 — Bloquant / Incompréhensible**  | Empêche d’accomplir l’action principale en < 3 s ou prête à confusion sur la promesse (culpabilisation, ambiguïté repos vs annulation, bug mobile). | Bouton illisible sur 390 px, wording jugé culpabilisant, action Plan B incomprise, bug tactile.        | **Corriger immédiatement** avant l’ouverture J0 et consigner l’avant/après dans le Livrable 3. |
| **P1 — Friction UX / Simplification** | Fonctionne mais demande trop de clics, trop de texte affiché d’un coup, ou libellé à raccourcir.                                                    | Tableau du Bilan jugé trop dense, demande de raccourci plus visible, ajout d’un sport ou tag manquant. | **Intégrer dans le backlog V2** (divulgation progressive renforcée, ajustements UI).           |
| **P2 — Idée d’évolution (Post-bêta)** | Bonne idée non indispensable au protocole H1/H2 de 4 semaines.                                                                                      | Exports avancés, intégration montre tierce, personnalisation esthétique poussée.                       | **Noter dans le carnet de route post-J28** sans alourdir le MVP bêta.                          |
