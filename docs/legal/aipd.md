# Analyse d'Impact relative à la Protection des Données (AIPD) — Myrte (RGPD art. 35)

> Ce document est un projet préparé avec l'aide d'un assistant IA à partir des textes officiels cités (RGPD art. 35, méthodologie CNIL PIA). Il ne constitue pas un conseil juridique. Le projet Supabase de production est créé à Francfort (`eu-central-1`) depuis le 21/12/2026. L'archivage des DPA et la validation restent à faire avant le lancement `J0`.

- **Projet :** Myrte (Application PWA d'activité physique + étude pilote 4 semaines — domaine cible `https://myrte-app.axel-momper.fr`)
- **Responsable du traitement :** Axel Momper (particulier à titre non professionnel — MBA2 EPITECH Nancy · `mail@axel-momper.fr`)
- **Date :** 2026-12-04 · **Statut :** Brouillon structuré à finaliser et valider avant `J0`

## 1. Description systématique des traitements

- **Contexte :** Application web mobile-first aidant des adultes en reprise d'activité physique à organiser et adapter leurs séances, complétée par une étude expérimentale facultative de 4 semaines (`study_opt_in`).
- **Volume estimé :** socle initial de 7 à 10 participants adultes volontaires (pour au moins 5 suivis complets sur 4 semaines), plafond fixé à 15 participants maximum en phase pilote (inclusions ouvertes jusqu'au 29 mars 2027, clôture de la collecte le 30 avril 2027 ; tout dépassement éventuel serait documenté et la présente analyse mise à jour).
- **Architecture :** Monorepo séparant physiquement l'application utilisateur (`apps/web`), l'interface chercheur (`apps/admin`, MFA AAL2 obligatoire) et PostgreSQL/Supabase protégé par Row Level Security (activée sur toutes les tables, contrôlée par les tests `pgTAP`).
- **Liste d'attente (`TR-09`) :** avant l'ouverture, un visiteur peut laisser son adresse e-mail avec un consentement non pré-coché. Elle est stockée dans un schéma privé, masquée dans l'admin, supprimée à la désinscription ou 30 jours après le message d'ouverture.
- **Notification d’un commentaire, d’une réaction ou d’une réponse à un Coup de mou :** sous le réglage « Encouragements reçus », donc seulement après accord ; une par publication et par jour ; le message ne nomme ni la personne ni le contenu (migration 0150).
- **Photo de profil :** facultative, vignette de 128 px réduite sur l'appareil (métadonnées retirées), vue des seuls amis acceptés, et de ceux qui cherchent la personne si elle accepte d'être trouvée par son nom, effacée d'un geste ou avec le compte. Aucune reconnaissance faciale.
- **Recherche par nom et amis en commun :** décision du 22/12/2026. Seules apparaissent les personnes qui ont activé « On peut me trouver par mon nom », jamais activé d'avance et retirable d'un geste. Les autres membres voient leur nom, leur photo et le nombre d'amis en commun, sans le nom de ces amis. Dix résultats au plus, deux lettres au moins, aucune recherche enregistrée, personnes bloquées exclues dans les deux sens. Risque résiduel : une personne qui n'a qu'un ou deux amis peut deviner lequel est en commun.
- **Cercle (`TR-03`) :** publications, photos, commentaires, sorties et défis, visibles des seuls amis (ou amis proches), sauf les sorties que l'organisateur rend publiques. « Ami proche » demande l'accord des deux personnes et prend fin pour les deux dès que l'une s'en retire (migration 0149). Les anciens classements à sens unique ont été effacés, sans être révélés. Sur une publication, chacun voit le total des réactions, jamais qui a réagi.
- **Données exclues par conception :** aucune géolocalisation GPS, aucun traceur publicitaire/analytics tiers, aucun diagnostic clinique. **Données de santé au sens de l'art. 9 RGPD** : le suivi privé facultatif du poids (kg) est conservé ; les mensurations (cm) ne le sont pas (décision d'Axel du 19/12/2026, minimisation : voir `ajustements-minimisation-rgpd.md`). Ces données restent privées par défaut, ne sont activées qu'avec un consentement explicite et séparé (art. 9.2.a), se suppriment en 1 clic et ne sont jamais reprises dans l'export de recherche sans ce consentement.

## 2. Nécessité et proportionnalité

- **Minimisation (art. 5.1.c) :** les données collectées se limitent strictement à l'organisation de la pratique et, sur consentement séparé, aux indicateurs `H1`/`H2` pseudonymisés.
- **Mode social des séances (migration 0132) :** « seul / à deux / en groupe » est un choix facultatif de la personne, jamais déduit (ni GPS, ni lien automatique avec un contact). Il n'identifie aucun tiers, n'est visible que de son auteur, figure dans son export « Mes données » (ligne de séance) et n'est pas dans l'export chercheur (colonnes explicitement listées). Pas de donnée de santé supplémentaire.
- **Dissociation compte / étude :** refuser ou quitter l'étude n'altère pas l'accès au compte applicatif.
- **Ajustements de minimisation depuis le Livrable 2 :** mensurations non conservées, liste d'attente à durée courte, installation obligatoire sur téléphone, questionnaire d'arrivée accompagné, avis sans compte (décisions du 20/12/2026) : voir [`ajustements-minimisation-rgpd.md`](ajustements-minimisation-rgpd.md).
- **Droits des personnes (art. 12–22) :** pages publiques `/mentions-legales`, `/confidentialite`, `/cgu`, export JSON intégré (« Mes données », art. 20), retrait d'étude indépendant de la suppression du compte. Au retrait, la personne choisit de supprimer ses réponses ou de les laisser sous un code, sans textes libres ; sans choix, elles sont supprimées au bout de 30 jours (migrations 0111 et 0137).

## 3. Appréciation des risques et mesures de réduction

| Risque                                                                                | Vraisemblance initiale | Gravité initiale | Mesures techniques et organisationnelles en place                                                                                                                                                        | Risque résiduel                                                   |
| :------------------------------------------------------------------------------------ | :--------------------- | :--------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------- |
| Accès illégitime aux données d'un autre utilisateur (IDOR / BOLA)                     | Modérée                | Élevée           | Isolation PostgreSQL RLS testée par `pgTAP`, fail-closed sur les préréglages de partage                                                                                                                  | Faible                                                            |
| Compromission du back-office chercheur (`apps/admin`)                                 | Faible                 | Élevée           | Application séparée, MFA AAL2 obligatoire, vues pseudonymisées uniquement, CSP/HSTS stricts                                                                                                              | Faible                                                            |
| Fuite de contenus du Cercle (publications, photos) hors des amis choisis              | Modérée                | Modérée          | Bucket privé et URL signées de 5 minutes, visibilité vérifiée en base, blocage appliqué partout, photos effacées avec le compte                                                                          | Faible                                                            |
| Fuite de données locales sur appareil partagé (mode hors-ligne)                       | Modérée                | Modérée          | Expiration automatique à 7 jours, purge verrouillée par compte à la déconnexion (`privacy-cleanup-lock.ts`)                                                                                              | Faible                                                            |
| Fuite de données personnelles dans les journaux ou Web Push                           | Modérée                | Modérée          | Payloads Push limités à `{ category, url }`, journaux sans PII, `static-audit.mjs` bloquant les erreurs brutes                                                                                           | Faible                                                            |
| Fuite ou mauvaise utilisation de données de santé (poids)                             | Faible                 | Élevée           | Consentement explicite séparé (art. 9.2.a), privé par défaut, RLS propriétaire seul, purge en 1 clic, exclu de l'export de recherche sans consentement distinct, aucune comparaison entre amis (`TR-10`) | Faible (accès direct refusé, tests pgTAP 0123)                    |
| Ré-identification indirecte dans les exports de recherche                             | Faible                 | Modérée          | Pseudonymisation (`P01..PNN`), table de correspondance isolée, diffusion agrégée uniquement dans le mémoire                                                                                              | Faible                                                            |
| Fuite ou détournement de la liste d'attente (adresses e-mail, inscription d'un tiers) | Modérée                | Faible           | Schéma privé sans accès direct, adresses masquées dans l'admin, lien de désinscription dans le message, purge planifiée, plafond de la liste                                                             | Faible à modéré tant que l'adresse n'est pas confirmée par e-mail |
| Vol ou perte de l'ordinateur qui contient les sauvegardes de la base                  | Faible                 | Élevée           | Copies chiffrées, hors du dépôt, 30 jours au plus, suppressions rejouées après une restauration                                                                                                          | Faible si la clé est conservée ailleurs que sur cet ordinateur    |

### Transferts hors Union européenne (vérifiés le 21/12/2026 sur les pages officielles)

- **Supabase** (Supabase Pte. Ltd., Singapour) : base, comptes, photos et sauvegardes dans la région choisie, Francfort (`eu-central-1`) ; journaux, télémétrie et accès du support possibles ailleurs, sous clauses contractuelles types (SCC).
- **Resend** (Plus Five Five, Inc., États-Unis) : reçoit l'adresse de **toute personne qui crée un compte** (e-mail de confirmation), et stocke adresse, contenu et trace d'envoi 30 jours aux États-Unis, quelle que soit la région d'envoi. SCC intégrées au DPA.
- **Netlify** (Netlify, Inc., États-Unis) : héberge les pages et les formulaires de la maquette. Data Privacy Framework, SCC en secours. Son DPA interdit d'y envoyer des données sensibles : aucune donnée de santé ne doit passer par Netlify Forms.

### Points ouverts, à trancher avant la validation

- **Qui est responsable du traitement ?** Ce document désigne Axel Momper. Or la CNIL indique, pour un mémoire portant sur une recherche en santé, que le responsable est l'établissement de l'étudiant et que l'étudiant ne fait pas les formalités en son nom propre. À faire confirmer par le délégué à la protection des données de l'école.
- **L'étude relève-t-elle du « domaine de la santé » ?** Si oui, une formalité préalable auprès de la CNIL peut être nécessaire en plus de l'AIPD. À poser au même interlocuteur.
- **Fatigue, « légère gêne » et ressenti** sont enregistrés pour tous les comptes sur la base du contrat (`TR-02`). S'ils sont considérés comme des données de santé, il leur faut une exception de l'art. 9, donc un consentement explicite.

## 4. Plan d'action avant `J0`

- [x] Renseigner le statut d'éditeur, le contact RGPD (`mail@axel-momper.fr`), les durées de conservation et le volume pilote dans `LegalNoticePage.tsx`, `PrivacyPolicyPage.tsx`, `registre-traitements.md` et `aipd.md`.
- [x] Documenter et renseigner la procédure de notification de violation de données sous 72 h (art. 33–34) dans `docs/operations/INCIDENT-RGPD-72H.md` (e-mail `mail@axel-momper.fr`, téléphone d'astreinte conservé hors dépôt Git).
- [x] Projet Supabase de production créé en région UE le 21/12/2026 : Francfort, `eu-central-1`, sans compte ni donnée.
- [ ] Vérifier les coordonnées LCEN sur les profils Netlify/Supabase et archiver les DPA signés (art. 28) de Supabase et Netlify avant `J0`.
- [ ] Valider formellement le présent document avant l'ouverture des inscriptions `J0`.
- [x] Poids ajouté au registre (`TR-10`) et au §3 (risque de fuite de données de santé).
- [x] Migration 0123 : consentement séparé du poids, mesures privées, retrait qui supprime tout, tests pgTAP.
- [x] Texte du consentement `body-metrics-v1` validé par Axel (19/12/2026) et écran d'activation présent dans `apps/web`.
- [x] Liste d'attente (`TR-09`) ajoutée au §1 et au §3, notice affichée sous le formulaire de la vitrine (résumé et version complète).
- [ ] Archiver le DPA de Resend, déjà signé par Resend et téléchargeable depuis le compte, avant le premier envoi.
- [ ] Vérifier en production que les cinq tâches sont planifiées : `select jobname from cron.job` montre `myrte-purge-waitlist`, `myrte-purge-study-withdrawals`, `myrte-purge-email-outbox`, `myrte-inactive-accounts` et `myrte-purge-expired-study`.
- [x] Suppression automatique des comptes inactifs depuis 12 mois, avec avertissement, et des données d'étude à l'échéance (migration 0142, tests pgTAP, voir la note du registre).
- [ ] Renseigner la date de soutenance dans `private.study_settings.defense_on` dès qu'elle est connue, et effacer à l'échéance les exports de recherche téléchargés.
