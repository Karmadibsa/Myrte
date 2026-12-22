# Sécurité de l'authentification et de l'envoi d'e-mails

Audit du 18 décembre 2026. Les réglages marqués « Dashboard » ne sont pas versionnés : ils se vérifient à la main dans Supabase avant toute ouverture aux testeurs.

## Ce que le code fait déjà

- Réponse identique à « mot de passe oublié » que le compte existe ou non (pas d'énumération).
- Erreur de connexion générique, mot de passe limité à 128 caractères, minimum 10.
- Redirections post-connexion limitées aux chemins internes (`auth/redirect.ts`).
- Lien de réinitialisation expiré ou déjà utilisé : page dédiée avec nouveau lien.
- Après changement de mot de passe : fermeture des autres sessions.
- Admin : MFA obligatoire (AAL2) et rôles vérifiés côté base.

## Checklist production (Dashboard Supabase)

1. **SMTP personnalisé obligatoire.** Le SMTP par défaut de Supabase est limité à quelques e-mails par heure et réservé aux membres de l'équipe : les testeurs ne recevraient rien.
2. Domaine d'envoi avec **SPF, DKIM et DMARC** valides ; expéditeur sobre (`no-reply@` du domaine du projet).
3. Auth > URL Configuration : `Site URL` = domaine de production ; `Redirect URLs` limitées aux domaines exacts web et admin (pas de `**` ni de localhost en production).
4. Auth > Providers > Email : confirmation d'e-mail activée (obligatoire : sans elle, un compte s'ouvre avec l'adresse d'un tiers), `Secure password change` activé, longueur minimale 10, protection contre les mots de passe compromis activée (offre Pro).
5. Auth > Rate Limits : conserver les plafonds d'e-mails par heure, activer un CAPTCHA (Turnstile ou hCaptcha) sur inscription et réinitialisation avant l'ouverture publique.
6. Modèles d'e-mails en français, sans donnée de santé ni détail de séance ; durée de validité du lien de réinitialisation : 1 heure.
7. Rotation du secret du worker de notifications et des clés VAPID si l'un a pu être exposé.
8. Admin : désactiver les inscriptions sur le projet admin ou n'y créer les comptes que par invitation.

En local, `supabase/config.toml` applique la même règle : l'e-mail de confirmation arrive dans Mailpit (http://localhost:54324). L'audit statique refuse un retour en arrière.

## À compléter plus tard

- Suppression de compte en libre-service : faite (migration 0111, écran « Mes données »).
- Les 4 e-mails transactionnels sobres du cahier des charges.

## E-mails transactionnels du CDC (§16.1) : état

| E-mail                                           | État                                                                                                                                                                      |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Confirmation d'adresse et mot de passe oublié | Modèles français dans `supabase/templates/`, branchés dans `config.toml`. En production, les coller dans Auth > Email Templates et brancher le SMTP de Resend.            |
| 2. Invitation au Cercle par e-mail               | Fait : bouton sur la page Cercle, 5 envois par 24 h au plus, adresse et jeton effacés de la file dès l'envoi.                                                             |
| 3. Ouverture des jalons d'étude                  | Fait : uniquement les participants consentants non retirés qui n'ont pas ouvert l'application depuis l'ouverture de la fenêtre, un seul e-mail par jalon, jamais pour J0. |
| 4. Notification « Bug ou idée ? »                | Fait : un e-mail par retour, vers l'adresse définie dans `ADMIN_FEEDBACK_EMAIL` (aucune adresse dans le code).                                                            |

## Mise en service de l'envoi (Resend)

Les e-mails 2 à 4 passent par la file `private.email_outbox`, vidée par la fonction `send-emails`. Secrets de fonction à définir :

| Variable                     | Exemple                                                                         |
| ---------------------------- | ------------------------------------------------------------------------------- |
| `RESEND_API_KEY`             | clé API Resend (jamais dans le dépôt)                                           |
| `EMAIL_FROM`                 | `Myrte <no-reply@votre-domaine.fr>` (domaine vérifié dans Resend : SPF et DKIM) |
| `APP_BASE_URL`               | `https://<site>/app`                                                            |
| `ADMIN_BASE_URL`             | adresse du site admin, pour le bouton « Ouvrir les retours » (facultatif)       |
| `ADMIN_FEEDBACK_EMAIL`       | adresse qui reçoit les retours                                                  |
| `NOTIFICATION_WORKER_SECRET` | le même que pour `send-notifications`                                           |

La migration 0148 appelle la fonction toutes les 15 minutes, dès que ses deux secrets sont dans le coffre de la base ([`MISE-EN-LIGNE.md`](MISE-EN-LIGNE.md)). Si Resend refuse la clé, le domaine ou le volume du jour (401, 403, 429), l'envoi s'arrête sans perdre d'e-mail et reprend plus tard. Tant que `RESEND_API_KEY` ou `EMAIL_FROM` manquent, la fonction répond 503 et la file attend sans rien perdre.

## Purge de la liste d'attente

La fonction `purge_waitlist()` (migration 0118) supprime les adresses prévenues depuis plus de `waitlist_retention_days` jours (30 par défaut). Elle est appelée par deux chemins idempotents : la fonction `send-emails` à chaque passage, et une tâche `pg_cron` quotidienne à 03:23 UTC (migration 0124, job `myrte-purge-waitlist`). Si `pg_cron` n'est pas activé sur le projet Supabase, la migration affiche un avertissement et ne planifie rien : activer l'extension dans le tableau de bord puis relancer `select cron.schedule('myrte-purge-waitlist','23 3 * * *','select public.purge_waitlist()')`. Vérifier avant l'ouverture : `select * from cron.job where jobname='myrte-purge-waitlist'`.
