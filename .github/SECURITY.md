# Politique de sécurité — Myrte

## Signalement responsable d’une vulnérabilité

Si vous découvrez une faille de sécurité dans **Myrte** (isolation RLS Supabase, contournement d’authentification/MFA, fuite de données personnelles ou faille XSS/CSP), **ne l’ouvrez pas en issue publique**.

- **Canal de signalement :** `[À COMPLÉTER : adresse e-mail sécurité / formulaire privé GitHub Security Advisory]`
- **Accusé de réception visé :** sous 48 heures ouvrées.
- **Évaluation & correctif visés :** qualification sous 5 jours ouvrés, correctif prioritaire sur les failles `Critical` / `High`.

## Versions et branches supportées

| Branche / Composant | Statut de support |
| :------------------ | :---------------- |
| `main` (production) | Supportée         |
| `dev` (intégration) | Supportée         |
| Branches archivées  | Non supportées    |

## Règles de confidentialité lors d’un signalement

- Utiliser exclusivement des comptes synthétiques ou de démonstration (`PTEST01..PTEST08`).
- Ne joindre aucun secret (`.env`, `SUPABASE_SERVICE_ROLE_KEY`, clé privée VAPID, jeton JWT) ni aucune donnée réelle de participant.
