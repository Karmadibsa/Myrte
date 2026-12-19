# 00 · Résumé exécutif

## En une phrase

Myrte a des fondations rares pour un projet de mémoire (vie privée, hors ligne et base de données très testées), mais l'écart principal n'est plus technique : c'est le **décalage entre la maquette (riche) et l'appli réelle (solide mais encore en V1)**, plus **trois sujets de conformité à régler avant d'ouvrir à qui que ce soit** (AIPD, liste d'attente, poids et mensurations).

## Situation actuelle

- Une appli de suivi sportif avec plan de secours et une étude de 4 semaines (hypothèses H1 et H2) pour le MBA2 EPITECH. Livrable 3 le 10 février 2027, cible de livraison complète le 1er février.
- Trois applis dans un monorepo : `apps/web` (utilisateur), `apps/admin` (chercheur), `apps/prototype` (maquette pour les testeurs), plus `packages/ui` et `packages/database`.
- Sur `dev` : environ 29 500 lignes de TypeScript pour le web, 20 000 pour la maquette, 102 migrations SQL, 850 tests de base pgTAP et 448 tests unitaires qui passent (preuve du 18/12 dans `docs/audit/2026-12-18-gate-p0-etat.md`).

## Ce qui fonctionne très bien et doit être conservé

1. **Une base de données défendue par défaut.** Droits ligne par ligne sur tout, 206 fonctions `security definer` qui fixent toutes leur `search_path` (contrôle lexical du 18/12), 850 tests qui passent.
2. **Le hors-ligne.** 20 fichiers de test dédiés, expiration des brouillons, purge à la déconnexion. C'est rare et coûteux à refaire.
3. **La vie privée comme principe.** Pas de GPS, pas de traceurs tiers, partage par niveaux, pseudonymisation à l'export, retrait de l'étude séparé de la suppression du compte.
4. **L'honnêteté documentaire.** La gate P0 dit « non passée » et nomme ce qui manque ; la matrice CDC sépare réel et maquette. Cette culture est la meilleure protection contre une démo trompeuse.
5. **Mesures de performance déjà prises.** Lighthouse 92 à 100 en performance, 100 en accessibilité, EcoIndex A sur les 3 écrans d'entrée (docs/operations/DEPLOIEMENT.md).
6. **Les décisions d'Axel sur le fond** : scroll minimal, annuler plutôt que modale, barres plutôt que camemberts, pas d'interface Potemkine. Elles sont cohérentes avec la littérature UX et à garder.

## Principales faiblesses

- **L'appli réelle n'a pas la V2** : 16 entrées de menu au lieu de 5 onglets (en cours, PR #74), aucune table pour posts, commentaires, photos, défis, sorties locales. C'est le plus gros chantier restant et celui qui menace le plus la date.
- **La conformité n'est pas bouclée** : l'AIPD est un brouillon, le registre des traitements ne couvre pas la liste d'attente, et l'AIPD affirme « aucune donnée médicale » alors que poids et mensurations sont conservés.
- **La chaîne de livraison est légère** : la CI ne lance ni les tests navigateur, ni audit des dépendances, ni Lighthouse, et l'alerte Dependabot est désactivée. `pnpm audit` signale aujourd'hui 11 failles (1 critique, 5 hautes), presque toutes dans des outils de build.
- **Trop de documents de passation** : 73 fichiers `*-HANDOFF.md` dans `docs/development/`. Un nouvel arrivant ne sait pas par où commencer.

## Risques critiques

1. Ouvrir la liste d'attente en janvier alors que le traitement n'est ni au registre ni couvert par l'AIPD validée (WWCDB-001).
2. Livrer « tout le CDC » le 1er février sans plan de repli si le social V2 glisse (WWCDB-006).
3. Étude invalidée par une définition de H1 ou une formule modifiée après les premières données (WWCDB-012).
4. Testeurs qui croient que la maquette montre l'appli réelle (WWCDB-013).

Détail complet : [09-Risk-Register.md](09-Risk-Register.md).

## Les dix améliorations au plus fort impact

| #   | Reco                                                                                          | Pourquoi maintenant                                 |
| --- | --------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| 1   | WWCDB-001 Boucler registre, AIPD et liste d'attente avant toute collecte                      | Obligation légale, bloque l'ouverture début janvier |
| 2   | WWCDB-002 Passer la gate P0 (tests navigateur, en-têtes, accessibilité manuelle, revue OWASP) | Rien d'« OK » sans exécution, la gate dit non       |
| 3   | WWCDB-007 Social V2 en RLS d'abord, sous-PR par sous-PR                                       | Plus gros chantier, plus gros risque de fuite       |
| 4   | WWCDB-006 Échelle de repli du périmètre pour le 10 février                                    | Protège le Livrable 3 sans renoncer au CDC          |
| 5   | WWCDB-012 Figer et versionner les définitions H1, H2 et formules avant J0                     | Validité scientifique du mémoire                    |
| 6   | WWCDB-004 Chaîne d'approvisionnement : audit des dépendances, Dependabot, scan de secrets     | Coût quasi nul, comble un angle mort                |
| 7   | WWCDB-005 Tests navigateur et budgets de performance dans la CI                               | Évite que la gate repasse à « non » à chaque PR     |
| 8   | WWCDB-014 Recette d'accessibilité manuelle (clavier, lecteur d'écran, zoom)                   | Un score Lighthouse de 100 n'est pas une conformité |
| 9   | WWCDB-013 Marquer visiblement « maquette » vs « app réelle »                                  | Honnêteté envers les testeurs, principe S31         |
| 10  | WWCDB-015 Index des docs et archivage des 73 passations                                       | Reprise possible sans IA                            |

## Décisions d'Axel (18/12/2026)

Tranchées : liste d'attente déclarée avant ouverture, AIPD corrigée pour le poids (mensurations en arbitrage), pas d'échelle de repli, dépôt public inchangé, contact `mail@axel-momper.fr` en place. Le détail ci-dessous garde les questions d'origine.

Cinq décisions, expliquées une à une avec leurs conséquences dans [12-Roadmap-And-Issues-Plan.md](12-Roadmap-And-Issues-Plan.md) (section « Décisions humaines ») : cadrage de la liste d'attente, mise à jour de l'AIPD pour poids et mensurations, échelle de repli du périmètre, licence du dépôt public, adresse de contact dédiée.

## Vision cible (février 2027)

Une appli réelle avec la même interface que la maquette (5 onglets, Motion Design System), une base testée de bout en bout y compris pour le social, un dossier légal signé, une CI qui prouve la qualité à chaque PR, et une étude dont les règles sont figées avant la première donnée.

## Prochaines étapes

1. Valider (ou amender) les décisions humaines ci-dessus.
2. Publier les issues du plan après validation, en fusionnant avec les issues existantes (#3, #5, #6, #7, #10, #17, #18, #70, #72) plutôt qu'en doublonnant.
3. Lancer les P0 avant l'ouverture de la liste d'attente.
