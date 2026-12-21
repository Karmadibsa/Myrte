# Maquette : la vraie application avec des données fictives

La maquette (`apps/prototype`) n'a plus d'écrans à elle. Elle garde la vitrine, les missions des
testeurs, la barre de démonstration et la vue chercheur. Tout le reste est la vraie application
(`apps/web`), construite en mode démo et affichée dans un cadre à l'adresse `/demo-app/`.

Une amélioration faite dans `apps/web` arrive donc dans la maquette sans rien recopier.

## Comment ça marche

- **Construction.** `apps/prototype/demo-app-plugin.mjs` lance `apps/web` en mode `demo`, en
  développement comme à la construction. Aucune commande de plus : `pnpm dev:prototype`,
  `pnpm dev:site` et `pnpm build:site` suffisent.
- **Données.** En mode démo, `apps/web/vite.config.ts` remplace `src/lib/supabase.ts` par
  `src/demo/supabase.ts`, un faux client gardé en mémoire et dans le navigateur. Rien ne part vers
  Supabase. Le code de la démo n'entre pas dans la construction normale.
- **Cloison.** `src/demo/isolate.ts` préfixe tout ce que la démo range dans le navigateur par
  `myrte-demo:`. La vraie application, servie sur le même site, n'est jamais lue ni effacée.
- **Lien avec la maquette.** Le profil passe par le nom du cadre (`myrte-demo:axel`). La démo envoie
  à la maquette l'écran affiché, le thème et chaque action ; `apps/prototype/src/app/demo-frame.ts`
  les traduit en événements pour les missions. Le formulaire « Bug ou idée ? » est renvoyé vers
  Netlify Forms (`myrte-feedback`), ou vers `.local-feedback/` en local.

## À faire quand l'application change

- **Nouvelle fonction de la base (RPC) ou nouvelle table lue par `apps/web` :** l'ajouter dans
  `apps/web/src/demo/handlers-*.ts`. Le test `src/demo/demo.test.ts` échoue et la nomme tant
  qu'elle manque.
- **Données de démonstration :** `src/demo/seed.ts`. Prénoms seuls, adresses en `example.org`,
  aucun poids. Le monde est refait chaque jour pour que la séance du jour soit toujours aujourd'hui.
- **Nouvel écran :** ajouter son nom en clair dans `SCREENS` (`demo-frame.ts`) pour le journal des
  tests.

## Vérifier

`pnpm test:e2e:prototype` ouvre les cinq onglets à trois tailles, rejoue les huit missions, et échoue
si une page plante ou si une requête sort de la maquette.
