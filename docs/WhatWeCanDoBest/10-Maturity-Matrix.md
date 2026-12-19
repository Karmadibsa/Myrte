# 10 · Matrice de maturité

Échelle de 0 à 5. « Confiance » = niveau de certitude de la note (H, M, B). Les notes reposent sur la lecture du code et de la documentation et sur les résultats exécutés le 18/12 ; elles ne sont **pas** des mesures. Poids : 3 pour les dimensions critiques (données et sécurité, conformité, fiabilité et tests, étude), 2 pour les importantes, 1 pour les secondaires.

| Dimension                         | Poids | Actuel     | Cible 10/02 | Preuves                       | Principales lacunes                               | Confiance |
| --------------------------------- | ----- | ---------- | ----------- | ----------------------------- | ------------------------------------------------- | --------- |
| Base de données et RLS            | 3     | 4          | 4           | 850 pgTAP verts               | Social V2 absent, restauration partielle          | H         |
| Sécurité applicative              | 3     | 3          | 4           | CSP, MFA admin, 0 innerHTML   | Revue ASVS non faite, avis de dépendances         | M         |
| Conformité RGPD                   | 3     | 2          | 4           | Notices, export, retrait      | AIPD non validée, registre incomplet, art. 9      | M         |
| Tests et qualité                  | 3     | 3          | 4           | 448 unitaires                 | E2E hors CI, pas d'appareils réels                | H         |
| Fiabilité et hors-ligne           | 3     | 4          | 4           | 20 fichiers de test           | Push non validé, conflits à trancher              | M         |
| Étude (validité et mesure)        | 3     | 2          | 4           | Protocole, admin en PR        | Définitions non figées, jeu de référence absent   | M         |
| Fonctionnel vs CDC                | 2     | 2          | 4           | Matrice CDC                   | Social V2, statuts, 5 onglets (en PR)             | H         |
| UX                                | 2     | 3          | 4           | Maquette, principes d'Axel    | Appli réelle pas alignée, pas de test usager      | M         |
| Direction artistique et mouvement | 2     | 3          | 4           | Fil UI en cours               | Non audité visuellement ici                       | B         |
| Accessibilité                     | 2     | 3          | 4           | Lighthouse 100, jsx-a11y      | Recette manuelle non faite                        | M         |
| Performance et sobriété           | 2     | 4          | 4           | Lighthouse 92-100, EcoIndex A | Pas de budget en CI, pas de test appareil modeste | M         |
| Architecture et code              | 2     | 3          | 4           | Monorepo cohérent, 0 TODO     | Doublons maquette/appli, gros fichiers            | M         |
| CI/CD et DevOps                   | 2     | 2          | 3           | 1 workflow                    | Pas d'E2E, de scan, de Lighthouse                 | H         |
| Observabilité                     | 1     | 1          | 2           | Journaux plateforme           | Aucune sonde ni alerte                            | H         |
| Documentation et transmissibilité | 2     | 3          | 4           | HANDOFF, runbooks             | 73 passations non triées, pas d'index             | M         |
| Open source et indépendance       | 1     | 2          | 3           | Licence claire                | Licence vs dépôt public, dépendance Supabase      | M         |
| Adoption et retours               | 1     | 3          | 4           | « Bug ou idée ? », UMUX-Lite  | Pas de critères de réussite des testeurs          | B         |
| IA et automatisation              | 1     | n/a        | n/a         | Aucune IA par choix           | À formaliser (ADR)                                | M         |
| SEO et visibilité                 | 1     | Non évalué |             | Vitrine pas en ligne          |                                                   |           |
| Internationalisation              | 1     | n/a        | n/a         | Public français               | Fuseau et formats à vérifier                      | B         |

## Score global

Moyenne pondérée des dimensions notées (poids 3, 2 et 1, `n/a` et non évalué exclus) : **environ 2,9 sur 5 aujourd'hui (106/37), cible environ 3,9 (143/37)**. Limites : les poids sont un jugement ; les notes d'autres fils (UI, sécurité, tests navigateur) pourraient changer plusieurs lignes ; une note de 4 en base ne compense pas un 2 en conformité, qui bloque l'ouverture. **Lire les lignes, pas la moyenne.**
