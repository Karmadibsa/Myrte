# Notification worker — runbook

Le worker `send-notifications` est une Edge Function **serveur à serveur**. Il ne doit jamais être appelé depuis le navigateur.

## Contrat de sécurité

- endpoint Edge Function ;
- méthode HTTP : **POST uniquement** ;
- Supabase JWT gateway désactivée uniquement pour cette fonction via `supabase/config.toml` ;
- authentification applicative obligatoire avec l'en-tête :
  `x-myrte-worker-secret` ;
- `SUPABASE_SERVICE_ROLE_KEY`, `VAPID_PRIVATE_KEY` et le worker secret restent exclusivement côté serveur ;
- le frontend ne reçoit que `VITE_VAPID_PUBLIC_KEY`.

Le fait d'avoir `verify_jwt = false` ne rend donc pas le worker public fonctionnellement : toute requête sans le secret dédié est rejetée par la fonction.

## Préparer l'environnement local

Créer un fichier local non committé :

`supabase/functions/.env`

à partir de :

`supabase/functions/.env.example`

Puis renseigner des valeurs **de test** :

- `SUPABASE_URL` ;
- `SUPABASE_SERVICE_ROLE_KEY` ;
- `VAPID_SUBJECT` ;
- `VAPID_PUBLIC_KEY` ;
- `VAPID_PRIVATE_KEY` ;
- `NOTIFICATION_WORKER_SECRET` ;
- éventuellement `MYRTE_APP_VERSION`.

Ne jamais recopier ces secrets dans `.env` sous forme `VITE_*`.

## Servir localement

Après `pnpm db:start` :

```bash
pnpm notifications:serve
```

La CLI Supabase affiche l'URL locale de la fonction.

## Invocation manuelle

Exemple PowerShell :

```powershell
$headers = @{
  "x-myrte-worker-secret" = $env:NOTIFICATION_WORKER_SECRET
}

Invoke-RestMethod `
  -Method Post `
  -Uri "http://127.0.0.1:54321/functions/v1/send-notifications" `
  -Headers $headers
```

Exemple shell/curl :

```bash
curl -X POST \
  "http://127.0.0.1:54321/functions/v1/send-notifications" \
  -H "x-myrte-worker-secret: $NOTIFICATION_WORKER_SECRET"
```

Résultat attendu : un résumé agrégé du lot, jamais les endpoints, clés Push, textes privés ou données métier détaillées.

## Tests négatifs obligatoires

Avant de considérer le worker valide :

1. `GET` => 405 ;
2. `POST` sans secret => 401 ;
3. `POST` avec mauvais secret => 401 ;
4. configuration VAPID/service role absente => 503 ;
5. aucun secret n'apparaît dans la réponse ou les logs ;
6. un job non livrable après claim est supprimé/replanifié côté serveur sans Push ;
7. 404/410 d'un endpoint => subscription révoquée ;
8. échec transitoire => retry/backoff ;
9. budget de retry épuisé => failed ;
10. payload Push limité à `category + url`.

## Scheduler

La migration 0148 appelle la fonction toutes les 5 minutes depuis la base, dès que ses deux secrets sont dans le coffre ([`MISE-EN-LIGNE.md`](MISE-EN-LIGNE.md)). Règles tenues :

- appeler uniquement en POST ;
- envoyer le worker secret depuis un secret store serveur ;
- ne jamais embarquer le service role dans un client ;
- avoir une cadence compatible avec la tolérance produit des rappels ;
- accepter l'idempotence/reconciliation déjà prévue côté DB ;
- exposer des logs de succès/échec sans données personnelles.

En local, les secrets du coffre n'existent pas : l'appel reste manuel.

## Validation navigateur

En parallèle du worker :

- permission accordée/refusée/bloquée ;
- absence de Service Worker => erreur explicite, jamais attente infinie ;
- abonnement navigateur enregistré côté serveur ;
- désabonnement propre ;
- navigation après clic limitée au même origin ;
- copie lock-screen générique ;
- logout détache l'abonnement au mieux des capacités navigateur.

## Statut

Ce runbook décrit **comment tester**. Il ne constitue pas une preuve que le worker a déjà été exécuté avec succès.
