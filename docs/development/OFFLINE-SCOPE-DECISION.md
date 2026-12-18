# Hors ligne : périmètre de la file et règle de conflit (proposition)

Issue #7. Relevé sur `dev` au commit `30ba88a`. **Proposition à valider par Axel** : rien n'est changé dans le code par ce document.

## État vérifié

- La file Dexie couvre exactement 4 mutations : `create_planned_session`, `create_spontaneous_session`, `record_session_result`, `submit_weekly_review` (`apps/web/src/offline/mutations.ts`).
- Les 36 fichiers de tests unitaires de `apps/web/src/offline` passent : 227 tests, 0 échec (Vitest, 18/12/2026).
- Les tests E2E hors ligne sont écrits mais **n'ont pas été exécutés** : cette partie dépend du fil « Réparer les tests navigateur sur dev » et de l'issue #6.
- Protection contre l'écrasement silencieux : `reschedule_session`, `update_planned_session` et la suppression de séance portent `p_expected_updated_at`. Le résultat et le bilan passent par une clé d'idempotence `clientRequestId` avec empreinte du contenu.

## Règle proposée

1. **Se met en file** (la saisie arrive souvent sans réseau, la perte coûte cher) : les 4 mutations ci-dessus, et seulement elles. Ajouter une mutation à la file doit rester exceptionnel.
2. **Exige le réseau** (l'effet dépend de l'état du serveur ou touche un tiers) : tout le social (demandes d'ami, invitations, encouragements, blocage, partage), les réglages de confidentialité et de notifications, le retrait de l'étude, la suppression de compte, l'envoi d'un retour « Bug ou idée ? ». L'écran dit clairement que l'action attend le réseau, sans la perdre silencieusement.
3. **Conflit** : une écriture ne remplace jamais une version serveur plus récente. Si la séance a changé pendant l'absence de réseau, la saisie locale est gardée, l'envoi est bloqué, et l'écran propose de relire la version serveur puis de reprendre ou d'abandonner le brouillon. C'est déjà le comportement implémenté pour la modification, le report et le résultat.

## Point à décider : les actions V2 du jour

Le CDC V2 ajoute des actions centrales qui n'existent pas dans la file : **Activer mon plan de secours**, **Adapter**, **Décaler**, et les statuts **Fait+**, **Repos choisi**, **Décalé**. Aujourd'hui `set_session_plan_b` et `activate_session_plan_b` sont des appels directs, sans version attendue ni file.

Proposition : ne pas créer de nouvelle file. Ces statuts s'enregistrent comme une variante de `record_session_result` (même idempotence, même contrôle de version), et l'activation du plan de secours en fait partie. Raison : sur le terrain, l'utilisateur décide de son plan B quand il est dehors ou en retard, donc souvent avec une mauvaise connexion. Il faut éviter le cas où la personne appuie sur « plan de secours » et perd son choix.

Alternative : exiger le réseau pour le plan de secours et afficher un message clair. Plus simple, mais risque de perdre justement le geste que Myrte veut encourager.

## Tests restant à faire

- E2E hors ligne puis resynchronisation avec conflit serveur, pour chacune des 4 mutations (à exécuter par le fil tests navigateur).
- Si la proposition ci-dessus est retenue : test unitaire et pgTAP de la variante « statut V2 » avec idempotence.

## Critères de sortie de l'issue

- Aucune écriture silencieuse n'écrase une donnée serveur plus récente : couvert côté code, à prouver par E2E.
- Conflit explicable et récupérable : couvert côté écran, à prouver par E2E.
- Périmètre de la file arrêté : en attente de ta décision sur les actions V2.
