# MYRTE — Création spontanée : anti-doublon durable

**16 octobre 2026 — branche `dev` ; tests écrits, non exécutés.**

## État du fonctionnement

- Les champs libres de l'activité spontanée sont conservés dans un brouillon propre au compte authentifié. Lors d'un changement de compte, le composant React est démonté puis recréé, ce qui masque immédiatement les informations du compte précédent.
- Avant une création en ligne, le brouillon courant est sauvegardé via la file IndexedDB existante, puis `potentiallySent: true` est enregistré **avant** le RPC `create_spontaneous_session`. Si l'écriture locale échoue, aucun RPC de création ne doit partir.
- Si le serveur ne fournit pas de confirmation exploitable ou si la réponse réseau est perdue, le marqueur et le `clientRequestId` survivent au rechargement. Le formulaire est bloqué pour une seconde création. La personne peut conserver **exactement** cette tentative dans la file locale avec le statut de réponse incertaine ; ce transfert n'émet pas de deuxième RPC.
- Le statut local est absent du contrat métier transmis à Supabase. Une réponse définitive de rejet peut libérer le verrou uniquement après l'acquittement durable du brouillon non envoyé. Si ce nettoyage local échoue, le comportement reste prudent.
- Tant que la tentative est incertaine, les champs et l'effacement du brouillon sont bloqués. Ainsi on ne peut effacer involontairement la seule copie de la tentative ni modifier sa clé d'idempotence et relancer une création.

## Recette Codex

**Aucun test n'a été exécuté dans cette passe.** Lancer TypeScript, ESLint, Vitest `spontaneous-form-draft.test.ts` et Playwright `spontaneous-uncertain-reload.spec.ts`, `spontaneous-draft-resume.spec.ts` et `spontaneous-session.spec.ts`. Les nouveaux E2E interceptent tous les RPC de création et retirent seulement le brouillon synthétique identifié par sa clé de requête.

Vérifier : clic immédiat avant les 250 ms d'autosave ; erreur de stockage avant RPC ; retour 403 puis acquittement IndexedDB ; réponse perdue suivie d'un F5 ; absence de second RPC ; compte A→B pendant la permission/connexion ; deux onglets partageant le brouillon ; succès serveur avec échec du nettoyage local ; mode hors ligne et transfert dans la file ; révision du `clientRequestId` après une nouvelle intention réelle. Les politiques RLS et les contraintes d'idempotence SQL restent la source d'autorisation et d'unicité. Aucune refonte UX/DA ni promotion vers `main`.
