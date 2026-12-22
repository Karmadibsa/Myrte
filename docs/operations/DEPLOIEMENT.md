# Déploiement Netlify et Supabase, audits de performance

> **Rien n'est en ligne.** La mise en ligne attend le feu vert explicite d'Axel. Ce guide prépare le jour J.
> Dernière vérification : 18 décembre 2026.

## 1. Deux sites Netlify

L'ordre des étapes et la liste des secrets sont dans [`MISE-EN-LIGNE.md`](MISE-EN-LIGNE.md).

| Site            | Contenu                                       | Fichier                   | Package directory | Publication       |
| --------------- | --------------------------------------------- | ------------------------- | ----------------- | ----------------- |
| Site unique     | `/` vitrine, `/demo` maquette, `/app` l'appli | `netlify.toml`            | vide              | `dist-site`       |
| Admin chercheur | `apps/admin`                                  | `apps/admin/netlify.toml` | `apps/admin`      | `apps/admin/dist` |

Pour les deux : _Base directory_ vide et code de `main`, publié à la main ([`MISE-EN-LIGNE.md`](MISE-EN-LIGNE.md), « Aucune publication automatique »). Netlify ne lit que des fichiers nommés `netlify.toml`, d'abord dans le _Package directory_, puis à la racine ([documentation](https://docs.netlify.com/build/configure-builds/monorepos/)). Sans _Package directory_, l'admin publierait le site unique à sa place.

`netlify.prototype.toml` et `netlify.admin-demo.toml` servent à publier la maquette ou l'admin de démonstration seuls. Ils ne sont pas utilisés par ces deux sites.

- **Pretty URLs** doit rester actif (réglage par défaut) : il ajoute la barre finale à `/app`. Ne jamais écrire une règle `/app` vers `/app/` : elle tourne en boucle.
- **Formulaires :** activer la détection dans _Forms_, republier, puis vérifier que `myrte-feedback` apparaît et régler la notification par e-mail.

## 2. Variables d'environnement (site unique et admin)

La vitrine appelle la fonction `waitlist` de Supabase : elle a besoin de `VITE_SUPABASE_URL` et `VITE_SUPABASE_PUBLISHABLE_KEY` (clé publique), et sa CSP autorise `https://*.supabase.co`. Sans ces variables, la liste d'attente ne fonctionne pas.

À saisir dans Netlify (_Environment variables_), jamais dans le dépôt :

- `VITE_SUPABASE_URL` : URL du projet Supabase de production ;
- `VITE_SUPABASE_PUBLISHABLE_KEY` : clé publique (publishable) uniquement. **Jamais** la clé `service_role` ;
- `VITE_VAPID_PUBLIC_KEY` : clé VAPID publique (web seulement) ;
- `VITE_APP_VERSION` : facultatif.

Sans les deux premières, l'appli affiche une page blanche (erreur `Missing VITE_SUPABASE_URL…`). C'est voulu : mieux vaut un échec visible qu'un faux fonctionnement.

La CSP n'autorise que `https://*.supabase.co` en connexion. Si un domaine Supabase personnalisé est utilisé, l'ajouter à `connect-src` dans `netlify.toml` et `apps/admin/netlify.toml`.

## 3. Supabase (projet de production, plan gratuit)

**État au 21/12/2026 :** projet créé à Francfort (`eu-central-1`), offre gratuite, migrations 0001 à 0137, sans compte ni donnée. Confirmation d'e-mail active, comptes et étude fermés, purges planifiées. Restent : Resend, les adresses des sites, les fonctions serveur et les migrations suivantes.

- **Pause :** l'offre gratuite met en pause un projet sans activité pendant environ une semaine. La liste d'attente, les comptes et les purges s'arrêtent alors. Ce qui est prévu pour l'éviter, et ses limites : [`MISE-EN-LIGNE.md`](MISE-EN-LIGNE.md).
- **E-mails en français :** l'offre gratuite refuse nos modèles tant que le SMTP de Resend n'est pas branché. Brancher Resend d'abord, puis envoyer les modèles.
- **`supabase config push` :** ne jamais la lancer avec un `supabase/config.toml` sans le bloc `[remotes.production]`. L'ancien fichier désactivait la double authentification de l'admin et envoyait les adresses `localhost`. Avec le bloc, la CLI prend les valeurs de production. Toujours lancer `supabase config diff --project-ref <ref>` avant : la première ligne doit citer `[remotes.production]`, et aucune adresse `localhost` ne doit apparaître. Ne jamais utiliser `--yes`, ni viser un autre projet du compte.
- **Liste d'attente avant les comptes :** fermer la création de comptes ne bloque pas l'inscription à la liste (test pgTAP 0117). Seul l'e-mail « c'est ouvert » est refusé tant que les comptes sont fermés, et c'est voulu.

1. Créer le projet **en région UE** (décision d'Axel du 20/12/2026 : la région ne se change pas après coup, donc à choisir à la création ; Francfort `eu-central-1` ou Paris `eu-west-3`), noter l'URL et la clé publishable. Vérifier ensuite la ligne _Region_ dans Project Settings, puis reporter le code exact dans `docs/legal/aipd.md`.
2. `supabase link --project-ref <ref>` puis `supabase db push` : applique toutes les migrations de `supabase/migrations` dans l'ordre. Lancer d'abord `pnpm test:db` en local.
3. **Ne pas** charger `supabase/seed.sql` en production (données de test).
4. Authentication → URL Configuration : mettre `Site URL` sur l'adresse Netlify de l'appli, et dans `Redirect URLs` les adresses `web` et `admin` (pas de joker `**` large). Ces valeurs figurent aussi dans le bloc `[remotes.production]` de `supabase/config.toml` : corriger les deux ensemble si le domaine change.
5. Authentication : confirmation d'e-mail **obligatoire** (décision d'Axel du 21/12/2026 ; la liste d'attente, elle, reste en inscription directe), MFA obligatoire pour le compte chercheur, inscriptions ouvertes seulement pendant la fenêtre d'étude.
   6 bis. Compteurs d'installation (migration 0135) : `supabase functions deploy install-event`, puis `supabase secrets set INSTALL_EVENT_ALLOWED_ORIGINS=https://<site-web>` (à défaut, les origines de `WAITLIST_ALLOWED_ORIGINS` sont reprises). Sans ce secret, rien n'est compté, sans erreur visible.
6. Liste d'attente de la vitrine (PR #63) : `supabase functions deploy waitlist`, puis `supabase secrets set WAITLIST_ALLOWED_ORIGINS=https://<site>` (une seule origine sur le site unique : la vitrine et la page `/app/liste-attente/quitter` partagent la même ; sans barre finale ni joker). Ces deux fonctions ont `verify_jwt = false` dans `config.toml`, car la clé publique n'est pas un JWT. La CSP de la maquette (`connect-src https://*.supabase.co`, sans chemin) couvre déjà l'appel vers `/functions/v1/...`. Tester depuis le site déployé un envoi réel **et une désinscription par le lien** : si la fonction ne répond pas, l'inscription bascule sans bruit sur Netlify Forms (États-Unis) et la désinscription échoue.
7. Fonction `send-notifications` : `supabase functions deploy send-notifications --no-verify-jwt`, puis secrets : `supabase secrets set VAPID_SUBJECT=… VAPID_PUBLIC_KEY=… VAPID_PRIVATE_KEY=… NOTIFICATION_WORKER_SECRET=…` (voir `docs/operations/NOTIFICATION-WORKER.md`). `SUPABASE_URL` et `SUPABASE_SERVICE_ROLE_KEY` sont fournis par Supabase.
   7 bis. Fonction `send-emails` : `supabase functions deploy send-emails --no-verify-jwt`, secrets dans `docs/operations/AUTH-EMAIL-SECURITY.md`. Sur le site unique, `APP_BASE_URL` se termine par `/app` (`https://<site>/app`), sinon les liens d'invitation et de désinscription mènent à la vitrine.
   7 ter. Fonction `purge-orphan-photos` : `supabase functions deploy purge-orphan-photos --no-verify-jwt`, à appeler une fois par jour en POST avec l'en-tête `x-myrte-worker-secret`. Elle efface les fichiers photo abandonnés et, en rattrapage, ceux des comptes supprimés.
   7 quater. Purges en base : `select jobname, schedule from cron.job` doit montrer `myrte-purge-waitlist`, `myrte-purge-study-withdrawals`, `myrte-purge-email-outbox`, et à partir de la migration 0142 `myrte-inactive-accounts` et `myrte-purge-expired-study`. Sinon, activer l'extension `pg_cron` puis relancer les blocs de planification des migrations 0124, 0137 et 0142.
   7 quinquies. Suppressions automatiques (0142) : redéployer d'abord `send-emails`, qui contient l'e-mail d'avertissement. Essai à blanc, sans rien modifier : `select private.preview_scheduled_deletions();` dans l'éditeur SQL. `accounts_to_delete` et `study_participants_to_delete` disent ce que la prochaine nuit effacerait ; `accounts_overdue_without_warning` doit rester à 0, sinon les e-mails ne partent pas. Date de soutenance, une fois connue : `update private.study_settings set defense_on = 'AAAA-MM-JJ';`.
   7 sexies. Appels planifiés (0148) : `cron.job` montre aussi `myrte-worker-emails`, `myrte-worker-notifications`, `myrte-worker-photos` et `myrte-purge-cron-log`. Ils restent sans effet tant que les deux secrets du coffre manquent ([`MISE-EN-LIGNE.md`](MISE-EN-LIGNE.md)). Contrôle après la pose, sans lire de secret : `select status_code, created from net._http_response order by created desc limit 5;` doit montrer des `200`. Un `503` signale un secret de fonction manquant, un `401` ou un `403` deux valeurs différentes.
8. Sauvegardes : suivre `docs/operations/BACKUP-RESTORE.md`. Le plan gratuit n'a pas de sauvegarde automatique conservée : programmer un export régulier.
9. RLS : vérifier dans le tableau de bord que toutes les tables du schéma `public` ont RLS activé (les tests pgTAP le couvrent déjà).

## 4. Check-list avant feu vert

- [x] **Projet Supabase de production créé en région UE** le 21/12/2026 : Francfort (`eu-central-1`), noté dans `docs/legal/aipd.md` et dans la notice de la liste d'attente.
- [ ] PR #57 et #58 fusionnées dans `dev`, puis `dev → main` par PR, CI verte.
- [ ] `pnpm check`, `pnpm test:db`, `pnpm test:e2e`, `pnpm test:e2e:admin` passent.
- [ ] **Confirmation d'e-mail active en production** : `curl -s https://<ref>.supabase.co/auth/v1/settings -H "apikey: <clé publishable>"` doit contenir `"mailer_autoconfirm":false`. Puis créer un compte de test : la connexion doit être refusée avant le clic sur le lien reçu, et acceptée après.
- [ ] En-têtes vérifiés sur le site déployé : `curl -I https://<site>` (CSP, HSTS, `X-Frame-Options`, `noindex`).
- [ ] `/sw.js` en `no-cache` (sinon une ancienne version reste chez les testeurs).
- [ ] Un envoi réel du formulaire « Bug ou idée ? » apparaît dans Netlify Forms.
- [ ] Domaine, e-mail de contact et mentions RGPD relus (`docs/legal/`).

## 4 bis. Mise en ligne de l'admin chercheur (`apps/admin`)

L'admin est un site Netlify **séparé** (fichier `apps/admin/netlify.toml`), avec ses propres variables `VITE_SUPABASE_URL` et `VITE_SUPABASE_PUBLISHABLE_KEY` (jamais `service_role`). Il n'a pas de clé VAPID.

Premier compte chercheur, une fois le projet Supabase de production prêt :

1. Créer le compte dans Authentication → Users (e-mail du chercheur, mot de passe fort).
2. Se connecter une fois sur l'admin et **enrôler la double authentification (TOTP)**. Sans session `aal2`, `get_my_admin_roles()` ne renvoie aucun rôle : l'admin reste fermé, c'est voulu.
3. Dans l'éditeur SQL de Supabase (rôle propriétaire, pas depuis l'appli) :
   `insert into private.admin_roles (user_id, role, active) values ('<uuid du compte>', 'researcher_admin', true);`
   Rôles possibles : `researcher_admin` (lecture pseudonymisée) et `technical_admin`.
4. Se reconnecter : les écrans (entonnoir, H1/H2, retours « Bug ou idée ? », exports) s'ouvrent.
5. Ne jamais partager l'adresse de l'admin avec les testeurs. Le site est en `noindex` et `robots.txt` interdit l'exploration, mais il n'est pas secret : la protection, c'est le MFA et RLS.

À vérifier avant l'ouverture : la déconnexion vide la session ; un compte non admin connecté voit l'écran de refus ; `curl -I` sur l'admin montre la CSP sans `unsafe-inline` pour les styles.

## 4 ter. Smoke check après déploiement et retour arrière

Smoke check à faire sur chaque site après la première mise en ligne. Les contrôles d'en-têtes sont automatisés : `node scripts/smoke-check.mjs https://<site> [--sw] [--app]` (lecture seule, affiche `SMOKE_CHECK_PASS` ou la liste des échecs ; `--sw --app` pour le site unique, rien pour l'admin). Le reste se fait à la main, une ligne par contrôle avec la preuve :

| Contrôle                             | Preuve attendue                                                              |
| ------------------------------------ | ---------------------------------------------------------------------------- |
| Code HTTP de l'adresse de production | `200` relevé avec `curl -sI https://<site>`                                  |
| En-têtes de sécurité                 | CSP, HSTS, `X-Frame-Options`, `noindex` présents dans la même sortie         |
| Console et réseau                    | Aucune erreur, ou liste relevée                                              |
| Parcours maquette                    | Vitrine, démo Vue Smartphone, envoi « Bug ou idée ? » visible dans Forms     |
| Parcours appli                       | Inscription, connexion, séance du jour (après branchement Supabase)          |
| Parcours admin                       | Connexion avec MFA, ouverture de l'entonnoir, refus pour un compte non admin |

**Retour arrière (Netlify)** : dans _Deploys_, ouvrir le déploiement précédent puis _Publish deploy_ (une action, sans reconstruction). Côté code, `git revert` du commit fautif sur `dev` puis nouvelle PR vers `main`. Le déploiement automatique peut être mis en pause (_Stop auto publishing_) avant de publier une version risquée.

**Retour arrière (base)** : une migration appliquée n'est pas annulée par Netlify. Avant tout `supabase db push` en production, faire une sauvegarde (voir `RESTORE-PREUVE-2026-12-18.md`) et écrire la migration inverse. Rien de cela n'a encore été répété sur un projet jetable.

Statuts des preuves de ce guide : les mesures Lighthouse et EcoIndex sont **simulées** (laboratoire local, pas de mesure terrain au 75e centile). Les contrôles de ce §4 ter sont **non faits** tant que rien n'est déployé.

## 5. Audits de performance (18/12/2026, build local servi en Brotli, sans réseau Supabase)

Méthode : `npx lighthouse <url> --chrome-flags="--headless --no-sandbox"` (Lighthouse 13, mobile simulé et bureau) puis `node scripts/audit-ecoindex.mjs <url>`. Pour `web` et `admin`, build avec des variables Supabase factices : on mesure l'écran de connexion.

| Page                    | Perf. mobile | Perf. bureau | Accessib. | Bonnes pratiques | LCP mobile | TBT mobile | Poids  | EcoIndex                            |
| ----------------------- | ------------ | ------------ | --------- | ---------------- | ---------- | ---------- | ------ | ----------------------------------- |
| Maquette `/`            | 100          | 100          | 100       | 100              | 0,8 s      | 60 ms      | 209 Ko | **A (85,2)**, 250 nœuds, 6 requêtes |
| Maquette `/?v=public`   | 99           | 100          | 100       | 100              | 0,8 s      | 70 ms      | 209 Ko | A (85,2)                            |
| Appli `web` (connexion) | 92           | 99           | 100       | 100              | 2,7 s      | 230 ms     | 244 Ko | **A (93,3)**                        |
| Admin (connexion)       | 96           | 100          | 100       | 100              | 2,1 s      | 10 ms      | 168 Ko | **A (94,4)**                        |

Le score SEO (45) est **volontaire** : les trois sites sont en `noindex` (étude de recherche privée). Les audits « meta description », « indexable », `llms.txt` et ARD ne s'appliquent pas. Un `robots.txt` (`Disallow: /`) a été ajouté pour que l'audit `robots.txt` ne reçoive plus la page HTML par erreur.

Limites : mesures sur l'écran d'entrée uniquement ; l'EcoIndex des écrans internes de la maquette (Bilan avec Sankey, etc.) est à refaire à la main après la refonte de l'interface. Le LCP de `web` en mobile simulé (2,7 s) est dû à l'ordre de chargement du JavaScript (une seule grosse entrée de 392 Ko précachée) : piste d'amélioration, découpage par route.
