# Consignes pour les agents (Antigravity, Codex, Claude…)

Ce fichier est un point d’entrée court. Les règles complètes sont dans les fichiers ci-dessous.

1. **`docs/HANDOFF.md` :** où en est le projet, ce qui reste à faire et dans quel ordre. Lis-le en premier.
2. **`CLAUDE.md` :** les règles du projet. Elles valent pour tous les agents.
3. **`docs/memoire/CAHIER-DES-CHARGES-FONCTIONNEL-V2.md` :** la spécification de référence.
4. **`.agents/profile.md` :** le profil du projet (rigueur stricte, données personnelles, budget 0 €/mois).

## Règles qui ne se discutent pas

- **Git :** jamais de push sur `main`. On passe par une branche courte issue de `dev`, puis une PR vers `dev`.
- **Mise en ligne :** pas de déploiement Netlify sans l’accord explicite d’Axel.
- **Données personnelles :**
  - ne jamais enregistrer ce que les testeurs tapent ;
  - ne jamais commiter de secret, ni `.env`, ni `.local-feedback/`.
- **Logo :** ne pas toucher au logo (`MyrteFlower`, favicon, icônes) tant qu’Axel n’a pas choisi sa piste.
- **Avant chaque PR :** `pnpm check`, qui lance le format, le lint, les types, les tests et le build.
