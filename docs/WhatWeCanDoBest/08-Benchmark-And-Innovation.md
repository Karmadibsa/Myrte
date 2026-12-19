# 08 · Benchmark et innovation

## État honnête du benchmark

**Le benchmark concurrentiel n'a pas été réalisé sur des sources externes** pendant cet audit : aucune recherche web, aucune consultation de documentation officielle ou d'avis d'utilisateurs de ces produits n'a été faite. Ce qui suit est une grille de travail et des hypothèses issues de ma connaissance générale (non vérifiées, [N6]). Rien ici ne doit être cité dans le mémoire sans vérification.

Pourquoi ne pas l'avoir bluffé : le projet est un mémoire, et une comparaison inventée coûterait cher en crédibilité.

## Grille à remplir (WWCDB-026, P2)

Produits à examiner, par catégorie :

- Suivi d'entraînement et social : Strava, Garmin Connect, Nike Run Club, Apple Fitness.
- Habitudes et régularité : Streaks, Habitica, Way of Life.
- Plan adaptatif : Runna, Fitbod, applis de plan de reprise.
- Étude de recherche : plateformes de journal de bord (ex. ResearchKit, mEMA) pour la façon de collecter H1 et H2.
- Méthode traditionnelle remplacée : carnet papier, tableur, groupe WhatsApp.

Pour chaque produit : onboarding, façon de traiter une séance manquée (culpabilisation, série brisée, repli proposé ?), partage social, vie privée, frustrations publiques (avis, forums), modèle économique. Hypothèse de départ à tester : **les applis à séries punissent la séance manquée, alors que Myrte propose un repli**. Si c'est vrai, c'est le vrai différenciateur et il mérite d'être placé sur la vitrine. Sinon, il faut le dire dans le mémoire.

## État de l'art et sources mobilisables

Sources que le mémoire (Livrable 2) cite déjà pour la partie scientifique : voir `docs/memoire/references/`. Pour l'ingénierie, références stables à citer sans les inventer : WCAG 2.2 (W3C), OWASP ASVS et Top 10, RGPD art. 9, 25, 30, 35, guides CNIL sur l'AIPD, RGESN (écoconception), Nielsen Norman Group sur la divulgation progressive, loi de Hick, loi de Fitts, Apple HIG. Dates et liens à vérifier au moment de la citation : voir [13-Coverage-And-Limitations.md](13-Coverage-And-Limitations.md).

## Pistes prospectives (non engageantes, P4)

1. **Un « mode semaine difficile » proposé automatiquement** quand deux imprévus se succèdent, avec contrefactuel (« sans ton plan de secours, séance annulée »). Valeur : renforce le cœur ; risque : influence H1, donc à proposer **après** l'étude.
2. **Export du Bilan en image** (déjà dans le plan) comme vecteur de recrutement doux ; vérifier qu'aucun lieu ni donnée sensible n'est inclus par défaut.
3. **Capsule d'étude publique** : un résumé hebdomadaire anonymisé du panel pour les testeurs, pour leur rendre quelque chose. Question éthique : consentement séparé.
4. **Si Myrte devait durer** : synchronisation avec Strava ou Apple Santé pour éviter la double saisie, au prix de la promesse « pas de GPS ». À ne pas faire pendant l'étude.

## Si on repartait de zéro

On garderait probablement : Supabase avec RLS, pnpm monorepo, design system partagé. On ferait différemment : définir **les 5 onglets et les statuts de séance dès le départ**, faire l'AIPD avant la première ligne de code qui stocke de la santé, et n'écrire qu'un seul moteur métier partagé entre maquette et appli.

## Si on devait simplifier de moitié

Conserver : séance du jour, plan de secours, Bilan avec Sankey, questionnaires, admin chercheur. Réduire : formats de défis (de 6 à 2), photos, sorties locales. C'est une description, pas une proposition : la décision d'Axel est de livrer tout le CDC.
