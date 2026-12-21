# Notice d'information : liste d'attente Myrte (version `notice-v2`)

> Projet de texte à relire par Axel avant l'ouverture de la liste d'attente (WWCDB-001). Ce n'est pas un conseil juridique. Ne rien y promettre que le code ne fait pas : la purge est planifiée en base (migration 0124), à vérifier en production.

**À afficher sous le formulaire**, avec une case **non pré-cochée** : « J'accepte que Myrte conserve mon adresse e-mail pour me prévenir de l'ouverture de l'étude. »

## Qui traite votre adresse ?

Axel Momper, particulier à titre non professionnel, dans le cadre d'un mémoire de MBA2 EPITECH. Contact : mail@axel-momper.fr.

## Pourquoi et sur quelle base ?

Pour vous envoyer un message quand l'étude s'ouvre. Base légale : votre consentement (RGPD art. 6.1.a). Vous pouvez aussi indiquer si l'étude vous intéresse : c'est facultatif et sans effet sur votre inscription.

## Quelles données ?

Votre adresse e-mail, la source du formulaire, votre réponse facultative sur l'étude, la version de cette notice et la date de votre consentement.

## Qui les reçoit ?

Axel Momper. Supabase (hébergement de la base, dans l'Union européenne, à Francfort), Resend (envoi du message d'ouverture, trace conservée 30 jours aux États-Unis), Netlify (formulaire de secours si la base ne répond pas, avec transfert hors UE encadré par des clauses contractuelles types). Aucune revente, aucun traceur publicitaire.

## Combien de temps ?

Jusqu'à votre désinscription (via le lien présent dans chaque message, l'adresse est alors supprimée immédiatement de notre base), ou au plus tard **30 jours après le message d'ouverture**.

## Vos droits

Accès, rectification, effacement, retrait du consentement à tout moment sans justification, limitation, opposition. Écrire à mail@axel-momper.fr ; réponse sous un mois. Réclamation possible auprès de la CNIL (cnil.fr).

## Avant d'ouvrir (liste de contrôle)

- [x] Durée de conservation validée par Axel (20/12/2026) ; purge planifiée (migration 0124) et testée en pgTAP.
- [ ] Tâche `myrte-purge-waitlist` constatée en production dans `cron.job`.
- [x] Région UE confirmée : Francfort (`eu-central-1`), 21/12/2026.
- [ ] DPA Resend, Supabase et Netlify archivés.
- [ ] Texte relu, case non pré-cochée vérifiée sur le vrai formulaire, lien de désinscription testé.
