# Mise en ligne de Myrte : qui fait quoi, dans l'ordre

> **Rien n'est en ligne, et rien ne part sur internet sans l'accord d'Axel.** Il regarde et critique d'abord tout en local (`scripts\launch-site.bat`). Préparé et essayé en local le 22/12/2026.
> Détails techniques : [`DEPLOIEMENT.md`](DEPLOIEMENT.md). Sauvegardes : [`BACKUP-RESTORE.md`](BACKUP-RESTORE.md).

La mise en ligne se fait en deux temps. La **liste d'attente** (début janvier) n'a besoin ni de Resend, ni d'e-mail, ni de compte. L'**ouverture des comptes et de l'étude** vient plus tard.

## Temps 1 : la vitrine et la liste d'attente

### Axel, en personne

1. **Regarder tout en local** et dire ce qui ne va pas. Les vrais prénoms restent dans la démo (décision du 22/12/2026).
2. **Compte Netlify** : il existe déjà, sur l'offre gratuite d'origine (« legacy »). Rien à créer. Ne pas accepter le passage à la nouvelle offre à crédits, il est définitif.
3. **Relire la notice** de la liste d'attente (`docs/legal/notice-liste-attente.md`).
4. **Donner le feu vert**, en une phrase : mise à jour de `main`, site en ligne, fonction de la liste d'attente.
5. **Domaine** : une fois le site créé, ajouter chez l'hébergeur de `axel-momper.fr` une ligne `CNAME`, nom `myrte-app`, valeur `<nom-du-site>.netlify.app`. La propagation peut prendre jusqu'à un jour.

### Un fil, après ce feu vert

1. PR `dev` vers `main`, CI verte, puis fusion. Les tests de nuit et Dependabot démarrent alors tout seuls : GitHub ne les lit que sur `main`.
2. Fonction `send-emails` déployée **avant** les migrations : la 0142 a besoin de sa version à jour pour l'avertissement d'inactivité. Sans ses secrets, elle n'envoie rien.
3. Base de production : `supabase db push` des migrations manquantes, sans `seed.sql`, sauvegarde faite avant.
4. Fonctions `waitlist` et `install-event`, puis le secret `WAITLIST_ALLOWED_ORIGINS`.
5. Clés VAPID, fonctions `send-notifications` et `purge-orphan-photos`, puis les deux secrets du coffre (voir « Secrets »). C'est aussi ce qui évite la pause de la base.
6. Site Netlify « site unique », réglages du §1 de `DEPLOIEMENT.md`, détection des formulaires activée. **Publication à la main seulement** (voir « Aucune publication automatique »).
7. Contrôles : `node scripts/smoke-check.mjs https://myrte-app.axel-momper.fr --sw --app`, une inscription **et** une désinscription réelles à la liste d'attente, un retour « Bug ou idée ? » reçu.

## Temps 2 : les comptes, puis l'étude

### Axel, en personne

1. **Réponse du DPO d'Epitech** et validation de l'AIPD. Aucun vrai participant avant.
2. **Compte Resend** (gratuit) : ajouter le domaine `envoi.axel-momper.fr`, région Irlande (`eu-west-1`), suivi des clics et des ouvertures **désactivé**. Un sous-domaine protège la boîte `mail@axel-momper.fr`.
3. **DNS** : recopier les lignes affichées par Resend (un `MX` et un `TXT` sur `send.envoi`, un `TXT` sur `resend._domainkey.envoi`), plus un `TXT` sur `_dmarc.envoi` avec `v=DMARC1; p=none;`. Ne pas toucher aux lignes `MX` existantes.
4. **Clés Resend** : en créer deux, limitées à l'envoi et à ce domaine. L'une se colle dans Supabase (SMTP), l'autre dans les secrets des fonctions. Jamais dans une conversation.
5. **Contrats de sous-traitance** Supabase, Netlify et Resend : les télécharger et les garder hors du dépôt.
6. **Compte chercheur** : choisir le mot de passe et enregistrer la double authentification sur son téléphone.
7. **Offre Supabase** : décider s'il passe à l'offre Pro pendant la collecte (voir « Pause »).
8. **Donner le feu vert** pour ouvrir les comptes, puis l'étude.

### Un fil, après ce feu vert

1. SMTP de Resend dans Supabase (`smtp.resend.com`, port `465`, utilisateur `resend`), puis les deux modèles français. Supabase limite alors à 30 e-mails de compte par heure.
2. Secrets de la fonction `send-emails`. Essai réel vers une adresse d'Axel.
3. Site Netlify « admin », puis le rôle du compte chercheur (`DEPLOIEMENT.md` §4 bis).
4. Répétition de la restauration : `node scripts/restore-drill.mjs --reset-local`.
5. `VITE_SHOW_LOGIN = "true"` dans `netlify.toml`, par PR, puis ouverture des comptes depuis l'admin.
6. E-mail « c'est ouvert » depuis l'admin. Resend gratuit s'arrête à 100 e-mails par jour : au-delà, l'envoi reprend seul le lendemain.

## Secrets et réglages : où chacun se pose

Aucune valeur n'est écrite dans le dépôt, un ticket ou une conversation.

| Nom                                     | Où                                   | Qui la connaît                          | Temps |
| --------------------------------------- | ------------------------------------ | --------------------------------------- | ----- |
| `VITE_SUPABASE_URL`                     | Netlify, les deux sites              | publique                                | 1     |
| `VITE_SUPABASE_PUBLISHABLE_KEY`         | Netlify, les deux sites              | publique, jamais la clé secrète         | 1     |
| `VITE_VAPID_PUBLIC_KEY`                 | Netlify, site unique                 | publique                                | 1     |
| `WAITLIST_ALLOWED_ORIGINS`              | Secrets des fonctions Supabase       | `https://myrte-app.axel-momper.fr`      | 1     |
| `VAPID_SUBJECT`                         | Secrets des fonctions                | `mailto:` et l'adresse de contact       | 1     |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | Secrets des fonctions                | créées par une commande                 | 1     |
| `NOTIFICATION_WORKER_SECRET`            | Secrets des fonctions                | longue valeur au hasard                 | 1     |
| `myrte_worker_secret`                   | Coffre de la base (Vault)            | même valeur que la précédente           | 1     |
| `myrte_functions_url`                   | Coffre de la base (Vault)            | adresse du projet Supabase              | 1     |
| `RESEND_API_KEY`                        | Secrets des fonctions                | seconde clé Resend                      | 2     |
| Mot de passe SMTP                       | Supabase, Authentication, SMTP       | première clé Resend                     | 2     |
| `EMAIL_FROM`                            | Secrets des fonctions                | `Myrte <no-reply@envoi.axel-momper.fr>` | 2     |
| `APP_BASE_URL`                          | Secrets des fonctions                | `https://myrte-app.axel-momper.fr/app`  | 2     |
| `ADMIN_BASE_URL`                        | Secrets des fonctions                | adresse du site admin                   | 2     |
| `ADMIN_FEEDBACK_EMAIL`                  | Secrets des fonctions                | adresse qui reçoit les retours          | 2     |
| Phrase secrète des sauvegardes          | Gestionnaire de mots de passe d'Axel | Axel seul                               | 1     |

`SUPABASE_URL`, `SUPABASE_SECRET_KEYS` et `SUPABASE_SERVICE_ROLE_KEY` sont fournis par Supabase aux fonctions : rien à saisir. Dans Netlify, ne pas cocher « contient une valeur secrète » pour les variables `VITE_*` : elles sont publiques et se retrouvent dans les pages, ce qui ferait échouer la construction.

Le coffre se remplit dans l'éditeur SQL de Supabase, une fois la migration 0148 appliquée : `select vault.create_secret('<valeur>', 'myrte_worker_secret');`, puis la même commande pour `myrte_functions_url`.

## Pause de l'offre gratuite

Supabase met en pause un projet gratuit qui reçoit trop peu de requêtes pendant 7 jours. Quelques requêtes par jour suffisent d'ordinaire ([documentation](https://supabase.com/docs/guides/platform/free-project-pausing)).

- **Ce qui est prévu :** la migration 0148 fait appeler `send-notifications` toutes les 5 minutes. Chaque appel interroge la base par son interface publique, comme un utilisateur.
- **Limite :** Supabase décide seul et ne promet rien. Si la base est quand même mise en pause, ces appels s'arrêtent aussi.
- **Filet :** Supabase prévient par e-mail environ une semaine avant. Il suffit alors d'ouvrir le projet dans le tableau de bord. Une base en pause se relance d'un clic pendant un an.
- **Seule garantie :** l'offre Pro, à partir de 25 $ par mois, sans pause et avec 7 jours de sauvegardes quotidiennes. **Conseil :** rester gratuit pour la liste d'attente, passer en Pro du premier participant à la fin de la collecte (30/04/2027).

## Aucune publication automatique

Contrôle du 22/12/2026, en lecture seule :

- aucun workflow GitHub, script ou fichier du dépôt ne publie sur Netlify ni n'écrit sur la base de production ;
- aucun déploiement, statut ou commentaire de Netlify ou de Render trouvé sur le dépôt.

Les applications GitHub de Netlify et de Render ont toutefois accès au dépôt. Seules, elles ne publient rien. Mais si un site Netlify est **relié** au dépôt, chaque fusion dans sa branche le publie, et chaque PR peut créer une adresse d'aperçu publique. Donc :

- ne pas relier de site au dépôt avant le feu vert ;
- le jour venu, publier par une commande lancée à la main, d'abord en brouillon. Si le site est relié malgré tout, couper dans ses réglages la publication automatique, les aperçus de PR et les autres branches.

## Limites de l'offre Netlify d'Axel (gratuite, « legacy »)

Par mois : 100 Go servis, 300 minutes de construction, 100 envois de formulaire par site ([documentation](https://docs.netlify.com/manage/billing/billing-for-legacy-plans/legacy-pricing-plans/)). Pas de crédits, jamais de facture.

**Point à surveiller : les formulaires.** Une limite atteinte met en pause **tous les sites du compte**, y compris ceux sans rapport avec Myrte, jusqu'au passage à une offre payante ([documentation](https://docs.netlify.com/manage/billing/billing-for-legacy-plans/billing-faq-for-legacy-plans)). La documentation ne dit pas si les formulaires font exception ; par prudence, on considère que non. Chaque retour « Bug ou idée ? » et chaque fin de test compte pour un envoi. Netlify prévient par e-mail à 50, 75 et 90 %. À 75 %, publier une version du site sans les formulaires Netlify, puis désactiver leur détection. Désactiver la détection seule ne suffit pas : le réglage n'agit qu'à la publication suivante, et seulement sur les formulaires nouveaux ou modifiés ([documentation](https://docs.netlify.com/manage/forms/setup/)). La liste d'attente passe par Supabase et n'utilise un formulaire qu'en secours.
