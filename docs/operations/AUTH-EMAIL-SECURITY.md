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
4. Auth > Providers > Email : confirmation d'e-mail activée, `Secure password change` activé, longueur minimale 10, protection contre les mots de passe compromis activée (offre Pro).
5. Auth > Rate Limits : conserver les plafonds d'e-mails par heure, activer un CAPTCHA (Turnstile ou hCaptcha) sur inscription et réinitialisation avant l'ouverture publique.
6. Modèles d'e-mails en français, sans donnée de santé ni détail de séance ; durée de validité du lien de réinitialisation : 1 heure.
7. Rotation du secret du worker de notifications et des clés VAPID si l'un a pu être exposé.
8. Admin : désactiver les inscriptions sur le projet admin ou n'y créer les comptes que par invitation.

## À compléter plus tard

- Suppression de compte en libre-service (droit à l'effacement) : aujourd'hui possible uniquement sur demande par l'équipe. Elle nécessite une fonction serveur utilisant la clé `service_role`, jamais le navigateur.
- Les 4 e-mails transactionnels sobres du cahier des charges.

## E-mails transactionnels du CDC (§16.1) : état

| E-mail                                                                   | État                                                                                                                                               |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. Confirmation d'adresse et mot de passe oublié                         | Modèles français sobres versionnés dans `supabase/templates/`, branchés dans `config.toml`. En production, les coller dans Auth > Email Templates. |
| 2. Invitation au Cercle par e-mail                                       | À faire                                                                                                                                            |
| 3. Ouverture des jalons d'étude (participants `study_opt_in` uniquement) | À faire                                                                                                                                            |
| 4. Notification « Bug ou idée ? » à l'administrateur                     | À faire                                                                                                                                            |

Les e-mails 2 à 4 demandent une décision préalable : le fournisseur d'envoi (Resend ou autre), le domaine expéditeur avec SPF/DKIM, et le stockage de la clé API comme secret de fonction serveur. Architecture proposée : une table `private.email_outbox` alimentée par des RPC (idempotente, avec plafond par personne), vidée par le worker existant `send-notifications`, qui seul détient la clé. Aucune adresse n'est stockée en dehors de `auth.users`.
