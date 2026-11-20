# MYRTE — Historique et Tendances : données privées et états d'erreur

**16 octobre 2026 — branche `dev`, tests écrits non exécutés.**

## Historique

- Les résultats de `get_my_session_history` sont stockés avec le `user.id` de la requête ; `visibleAccountState` masque immédiatement ceux d'un compte précédent avant même le prochain effet React.
- Un chargement échoué ne devient plus silencieusement un historique vide. Le bouton de rechargement reste disponible et ne produit aucune écriture serveur.
- La liste vide ne s'affiche que si une requête a **réussi** et renvoyé un tableau vide.

## Tendances

- Le tableau et les preuves privées (activité, date, raison, organisation), la sélection ouverte et les erreurs sont réunis dans un état appartenant explicitement au compte qui les a demandés. Changement de compte ou démontage invalide les callbacks périmés.
- L'échec de `getTrends` ne signifie pas « aucune tendance ». Un échec de `get_trend_evidence_details` ne signifie pas « aucune preuve » : réessai dédié.
- Les preuves du constat A arrivant tardivement ne doivent pas effacer le chargement du constat B ; l'identité du détail en cours est vérifiée avant d'effacer le drapeau.
- Après un recalcul ou une mise à jour d'avis, les preuves précédemment chargées sont invalidées afin de ne pas être présentées comme actuelles sans nouvelle consultation.
- La RLS et la validation métier côté serveur restent obligatoires, en plus de la protection d'affichage client.

## Gate Codex

Exécuter `lib/account-state.test.ts`, `tests/e2e/history-load-recovery.spec.ts` et `tests/e2e/trends-evidence-recovery.spec.ts`. Tester les changements rapides de compte, les réponses tardives de `get_my_session_history`, `getTrends` et `get_trend_evidence_details`, les refus de droits, les erreurs réseau et les retours vides. Confirmer que les RPC d'écriture de tendance ne sont pas dupliqués par un double clic et que les nouveaux comptes n'héritent d'aucun texte privé. Ne pas annoncer une validation tant que ces scénarios n'ont pas tourné.

Pas de nouvelle DA, migration ou modification de `main` pendant cette passe.
