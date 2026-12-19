# 05 · Sécurité, confidentialité, éthique, licences

Le fil « sécurité » traite la revue détaillée. Ici : ce qui a été **exécuté ou lu** pendant cet audit, et ce qui relève de la stratégie. Aucune vulnérabilité sensible n'est détaillée au-delà de ce qui est public (avis de dépendances publics).

## Modèle de menaces proportionné

Actifs : données de séances et de ressenti (sensibles par nature), poids (santé), e-mails, accès chercheur. Attaquants plausibles : un utilisateur curieux d'un autre compte (IDOR), un bot sur la liste d'attente ou l'inscription, un lien d'invitation divulgué, une compromission de compte admin. Non plausible à cette échelle : attaque ciblée étatique, DDoS soutenu.

## Constats vérifiés

| Contrôle                                                                               | Résultat                                            | Preuve                                                                          |
| -------------------------------------------------------------------------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------- |
| Fonctions `security definer` sans `search_path` fixé                                   | 0 sur 206 trouvées                                  | Exécuté (script lexical)                                                        |
| `innerHTML` ou `dangerouslySetInnerHTML` dans `apps` et `packages`                     | Aucun                                               | Exécuté (grep)                                                                  |
| En-têtes (CSP stricte, HSTS, nosniff, COOP, CORP, Permissions-Policy, X-Frame-Options) | Définis dans `netlify.toml`                         | Lu dans le code ; **non mesurés en ligne**                                      |
| `style-src 'unsafe-inline'` dans la CSP                                                | Présent                                             | Lu dans le code : compromis courant (styles injectés), risque faible, WWCDB-020 |
| Secrets du worker de notifications                                                     | Lus via `Deno.env`, pas de préfixe `VITE_`          | `couverture-tests-et-logs.md`                                                   |
| Logs navigateur                                                                        | Seulement `ErrorBoundary`, sans message utilisateur | Idem                                                                            |
| `pnpm audit`                                                                           | 11 avis : 1 critique, 5 hauts, 5 modérés            | Exécuté le 18/12                                                                |
| Dependabot                                                                             | Désactivé sur le dépôt                              | Exécuté (API)                                                                   |
| Admin chercheur                                                                        | MFA AAL2, application séparée, vues pseudonymisées  | Lu dans la doc (AIPD) et le code                                                |

### Détail des 11 avis `pnpm audit`

- `react-router` 8.4.0 (web et admin), 2 avis hauts : exigent un rendu serveur (SSR, turbo-stream). Myrte est une SPA : **probablement non exploitable** [Hypothèse], mais à corriger ; PR #61 le fait. Source : GHSA-2rq8-3rm6-2w8f, GHSA-qhgm-jj2j-75wj.
- `cross-spawn` (critique et hauts), `glob`, `minimatch`, `terser` : tous sous `apps/admin > vite-plugin-pwa > workbox-build`, donc **outils de build, pas du code livré au navigateur**. Risque réel faible ; à corriger par mise à jour ou contournement (`overrides`).
- `zod` via `eslint-plugin-react-hooks` : outil de développement.

Ne pas confondre « présent dans l'arbre de dépendances » et « exploitable » : aucun de ces avis n'a été testé en exploitation.

## Revue OWASP ASVS

**Non faite.** Reste le gros morceau : contrôle d'accès de chaque RPC exposée à `anon` et `authenticated`, limitation de débit, validation côté serveur, parcours de réinitialisation de mot de passe (message neutre qui ne dit pas si le compte existe), upload photo (type MIME, taille, URL signées) pour le futur social. Fait par le fil sécurité ; ce fichier n'en tient pas lieu (WWCDB-002).

## Confidentialité et RGPD

| Sujet                                                                                                                                  | Constat                                                                                                                                                                                                                                     | Gravité                            |
| -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------- |
| **AIPD**                                                                                                                               | Brouillon du 04/12, **non validé**. Région UE Supabase non confirmée, DPA non archivés                                                                                                                                                      | P0 avant J0                        |
| **AIPD dit « aucune donnée médicale »** alors que le poids est conservé (décision d'Axel ; les mensurations ont été retirées le 19/12) | Incohérence à corriger. Ces données sont des données de santé au sens de l'art. 9 : consentement explicite spécifique, mention dans l'AIPD et le registre, purge en un clic, privées par défaut, hors export de recherche sans consentement | P0 avant exposition de la fonction |
| **Liste d'attente** (migration 0117, ouverture visée début janvier)                                                                    | Absente du registre des traitements `TR-01` à `TR-06` et de l'AIPD. Collecte d'e-mails : finalité, base légale, durée, mention d'information, sous-traitant (Supabase, Netlify forms de secours, Resend) à écrire **avant** l'ouverture     | P0                                 |
| Contact RGPD                                                                                                                           | Adresse personnelle publiée dans un dépôt public et dans les pages légales                                                                                                                                                                  | P2, WWCDB-021                      |
| Vrais prénoms des proches dans la démo                                                                                                 | Décision d'Axel de les garder, prénoms seuls ; accord des proches à confirmer avant mise en ligne (checklist #70)                                                                                                                           | Suivi                              |
| Photos (futur social)                                                                                                                  | Photos de personnes, éventuellement de tiers : consentement, retrait, droit à l'image à cadrer                                                                                                                                              | P1 avec WWCDB-007                  |
| Dark patterns                                                                                                                          | Aucun détecté dans le code ; Annuler plutôt que modale est un bon principe. Non revu écran par écran                                                                                                                                        | Non évalué                         |

Ce fichier n'est pas un avis juridique. La validation de l'AIPD relève d'Axel, idéalement relue par le référent de l'école ou un juriste.

## Licence et ouverture

- `LICENSE` : « Tous droits réservés » (© 2026 Axel Momper).
- Dépôt GitHub : **public**. Conséquence : le code est visible mais **non réutilisable** juridiquement, ce qui est cohérent avec un mémoire, mais incohérent avec l'idée de partager « au monde ».
- Les skills d'Axel (`agent-skills-suite`) sont en CC-BY-NC-SA, public.
- À décider (WWCDB-022) : garder « tous droits réservés » et passer le dépôt en privé, ou choisir une licence (AGPL pour empêcher une reprise SaaS fermée, MIT pour la liberté maximale), ou séparer le code (open) des données et textes de l'étude.
