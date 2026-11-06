# Copie documentaire — Myrte — Audit de cohérence pré-Figma et registre des décisions — v1.0

Source modifiable : https://docs.google.com/document/d/1JpwOq9AX6sJMAC3puKGpB9hkNqBzt4wI-i1DnDVQ5Gw/edit

Version historique de référence. Ne pas confondre avec la version fonctionnelle `dev` ni avec le protocole de 4 semaines.

---

﻿MYRTE — AUDIT DE COHÉRENCE PRÉ-FIGMA ET REGISTRE DES DÉCISIONS — v1.0


Date : 5 octobre 2026
Statut : revue transversale des documents maîtres avant audit design


1. Objectif


Vérifier que les documents fonctionnels, métier, backend, QA, privacy, sécurité, architecture et protocole racontent le même produit avant de lancer l’audit UX/DA/logo puis Figma.


Cette revue ne cherche pas à ajouter de nouvelles fonctionnalités.


Elle cherche :
- contradictions ;
- anciennes décisions restées dans un paragraphe ;
- ambiguïtés ;
- points réellement ouverts ;
- points volontairement reportés ;
- validations pré-lancement à ne pas confondre avec des décisions produit.


2. Documents maîtres revus


- Myrte — Synthèse pré-Figma — v1.1
- Myrte — Cahier des charges fonctionnel — v0.2 — pré-Figma
- Myrte — Modèle de données et règles métier — v0.1
- Myrte — Schéma Supabase, RLS et architecture backend — v0.1
- Myrte — Critères d’acceptation, QA et instrumentation — v0.1
- Myrte — Architecture projet, environnements et déploiement — v0.1
- Myrte — Cycle de vie des données, sauvegardes et restauration — v0.1
- Myrte — Jeu de données synthétique et scénarios de démonstration — v0.1
- Myrte — Confidentialité, RGPD et minimisation des données — v0.1
- Myrte — Threat model et sécurité applicative — v0.1
- Myrte — Brouillons notice participant, consentement et confidentialité — v0.1
- Myrte — Plan de développement et backlog — v0.1
- Myrte — Issue future — Audit qualité web avant production
- Charte graphique v0.2 — base à auditer


3. Corrections de cohérence réalisées pendant la revue


C01 — Protocole final
Anciennes mentions « formulaire final » / « questionnaire final à venir » présentes dans des sections plus anciennes du cahier.


Correction :
- questionnaire initial externe T0 ;
- bilan hebdomadaire natif ;
- entretien initial ;
- entretien intermédiaire 4–6 semaines ;
- entretien final 8–12 semaines ;
- aucun questionnaire final externe supplémentaire dans le protocole actuel.


C02 — Recherche hebdomadaire
Décision confirmée :
aucun Google Form hebdomadaire.


C03 — Motivation 1–5
Décision confirmée :
ancienne note de motivation supplémentaire supprimée du MVP.
Feeling Scale reste la mesure post-séance.


C04 — Calendrier Historique
Décision confirmée :
pas de vue calendrier dans le MVP initial.
Liste chronologique.
Réévaluation seulement après tests.


C05 — Séance ensemble
Décision confirmée :
niveau C.
Les sections détaillant son fonctionnement restent des spécifications optionnelles et ne font pas partie du noyau expérimental.


C06 — Partage « progression »
Décision confirmée :
retiré du MVP social.


C07 — Privacy santé
Ancienne raison explicite douleur / gêne / état physique retirée.
Référence actuelle :
« Je ne me sentais pas en condition », sans détail médical.


C08 — Admin MFA
Ancienne formulation « fortement recommandé » remplacée par :
MFA obligatoire avant accès admin à des données réelles.


C09 — Backend
Clarification :
le backend principal n’est pas « Edge Functions partout ».
Référence :
Data API/PostgREST + RPC PostgreSQL + RLS pour le chemin principal ;
Edge Functions uniquement pour secrets/appels externes/tâches spécifiques.


C10 — Étude / compte
Retrait de l’étude et suppression du compte sont deux actions distinctes.
C11 — MFA admin dans QA
Ancienne formulation résiduelle « MFA lorsque possible » corrigée dans les critères d’acceptation : AAL2 est obligatoire avant toute utilisation admin avec des données réelles.
C12 — Instrumentation recherche / protocole
Whitelist QA et modèle métier réalignées : study_action_completed n’est enregistré que si un signal fiable ou une confirmation explicite existe. pwa_installed, notifications_enabled et study_action_completed sont des événements de contexte technique ou protocolaire et ne constituent pas des indicateurs directs de H1/H2.


4. Registre — décisions LOCKED produit


D-P01
Positionnement : Myrte aide à organiser, observer, comprendre et ajuster une pratique ; pas de prescription.


D-P02
Cycle : observer → comprendre → ajuster.


D-P03
Adultes début/reprise/irrégularité ; pas de rééducation ou suivi médical.


D-P04
Minimum réaliste + rythme normal définis par utilisateur ; pas des quotas.


D-P05
Planification :
- jour + heure ;
- jour uniquement ;
- à placer dans la semaine.


D-P06
Déplacement = événement de planification, pas résultat final.


D-P07
Résultats :
- réalisée comme prévu ;
- réalisée avec adaptation ;
- annulée.
Spontanée distincte.


D-P08
Adaptation décidée/interprétée par utilisateur ; pas auto-classification agressive.


D-P09
Raisons :
1 principale + jusqu’à 2 secondaires + texte facultatif.


D-P10
Feeling Scale -5…+5 après activité réelle uniquement.


D-P11
Bilan hebdomadaire natif avec deux questions protocole.


D-P12
Ajustement facultatif ; Myrte ne change jamais automatiquement l’organisation.


D-P13
Tendances explicables :
- minimum 21 jours ;
- fenêtre 42 jours ;
- raison récurrente >=3 occurrences sur >=2 semaines ;
- contexte >=4 situations dont >=3 motif commun ;
- preuves visibles ;
- pas d’IA opaque.


D-P14
Cercle facultatif.
Myrte fonctionne complètement sans social.


D-P15
Amis + Amis proches sans cap arbitraire.


D-P16
Découverte :
lien/code volontaire + recherche exacte par identifiant.


D-P17
Aucun annuaire public.


D-P18
Aucun classement, streak social, compteur de popularité ou compétition.


D-P19
Encouragement + demande volontaire de soutien.


D-P20
Séance ensemble = niveau C, non bloquante.


D-P21
Historique chronologique, pas calendrier initial.


D-P22
Mobile nav permanente :
Accueil / Ma semaine / Suivi / Cercle.


D-P23
Étude = entrée secondaire, pas cinquième onglet mobile permanent.


D-P24
Desktop = vraie composition desktop, pas mobile étiré.


D-P25
Light + dark dès design system.


D-P26
WCAG 2.2 AA visé.


D-P27
PWA installable mais jamais obligatoire.


D-P28
Notifications facultatives et demandées contextuellement.


D-P29
Push noyau :
- séance avec heure précise ;
- bilan ;
- interaction sociale adressée.


D-P30
Offline :
brouillons seulement, pas offline-first complet.


5. Registre — décisions LOCKED backend / technique


D-T01
React + TypeScript + Vite.


D-T02
React Router + TanStack Query + RHF + Zod.


D-T03
Supabase PostgreSQL/Auth comme backend MVP.


D-T04
Netlify frontend.


D-T05
Resend pour SMTP Auth via domaine projet.


D-T06
PostgREST/Data API + RPC + RLS comme backend principal.


D-T07
Edge Functions secondaires.


D-T08
Web Push standard + VAPID.


D-T09
Dexie / IndexedDB pour brouillons.


D-T10
Monorepo pnpm.


D-T11
apps/web et apps/admin séparés.


D-T12
dev = staging ; main = production.


D-T13
Migrations versionnées = source de vérité DB.


D-T14
RLS + GRANT ensemble.


D-T15
Vues browser exposées : security_invoker=true.


D-T16
SECURITY DEFINER exceptionnel et audité.


D-T17
Schéma private pour tables internes lorsque pertinent.


D-T18
MFA aal2 obligatoire admin avant données réelles.


D-T19
Service worker sans cache Data API/Auth/RPC.


D-T20
Backups externes chiffrés + test de restauration.


6. Registre — décisions LOCKED recherche


D-R01
8–12 semaines utilisateur.


D-R02
Environ 10 participants prévus ; 20–50 techniquement possibles sans changer architecture.


D-R03
3–5 utilisateurs représentatifs minimum pour démonstration MVP selon cadre école.


D-R04
Trois entretiens.


D-R05
T0 externe :
notice + consentements adaptés + questionnaire initial.


D-R06
Pas de Form hebdomadaire.


D-R07
Pas de questionnaire final externe actuellement.


D-R08
Pas de statistiques inférentielles prévues.
Analyse descriptive + qualitative.


D-R09
participant_code comme identifiant recherche principal.


D-R10
Product/Study events en whitelist, pas tracking généralisé.


D-R11
Textes libres exclus analytics automatiques.


D-R12
Faible usage / abandon = information de recherche, pas « échec ».


7. Registre — privacy / sécurité LOCKED au niveau conception


D-S01
Pas de collecte volontaire diagnostic/pathologie/traitement/blessure détaillée.


D-S02
Pas de GPS, fréquence cardiaque, poids, sommeil dans MVP.


D-S03
Fatigue / énergie = contexte descriptif, aucune inférence médicale.


D-S04
Feeling Scale = ressenti post-séance, aucun diagnostic.


D-S05
Textes libres accompagnés d’une consigne de ne pas saisir de détails médicaux.


D-S06
Permission absente = privé.


D-S07
Social = vues minimales, jamais lecture large puis masquage React.


D-S08
Admin ne lit pas globalement messages/notes privées.


D-S09
Dumps production jamais Git.


D-S10
Staging = synthétique uniquement.


D-S11
Aucun secret dans frontend.


D-S12
Audit qualité web obligatoire avant Go réel.


8. Points DESIGN volontairement ouverts


O-D01
Logo final.


O-D02
Typographie finale.


O-D03
Ajustement éventuel palette après audit.


O-D04
Système d’icônes exact.


O-D05
Rayons / ombres / élévation finaux.


O-D06
Densité finale de chaque écran.


O-D07
Animations / transitions finales.


O-D08
Traitement visuel exact des états de séance.


O-D09
Design précis light/dark.


O-D10
Composition exacte admin desktop.


Ces points doivent être traités par audit DA/Figma, pas décidés arbitrairement ici.


9. Points PRÉ-LANCEMENT réellement ouverts


O-L01
Responsable exact du traitement.


O-L02
Base légale produit.


O-L03
Base légale recherche.


O-L04
DPO / contact données personnelles.


O-L05
Durée finale dataset recherche.


O-L06
Durée fichier de correspondance.


O-L07
Sort exact des données déjà collectées après retrait.


O-L08
Durée transcriptions / audio.


O-L09
Sous-traitants définitifs et vérification DPA/transferts.


O-L10
Nom de domaine / URLs finales.


O-L11
FERMÉ — région cible : West EU (Paris) / eu-west-3 pour staging et production, à sélectionner à la création tant qu’elle reste disponible.


O-L12
FERMÉ — My Drive > « Myrte — Backups chiffrés — PRIVÉ », archives chiffrées uniquement.


O-L13
FERMÉ — age avec clé privée conservée séparément du repo et du Drive.


O-L14
Décision Free vs Pro au moment de la période critique.


O-L15
Modalité institutionnelle de validation notice / consentement.


Ces points ne bloquent PAS l’audit design.
Ils bloquent le Go expérimentation / production selon le cas.


10. Points d’implémentation — décisions déjà fermées et vrais points restant ouverts


O-I01
RESTE OUVERT — versions exactes des dépendances au moment du bootstrap.


O-I02
FERMÉ — schéma private décidé avant code : admin_roles, admin_audit_log, technical_events, notification_jobs, invite_tokens, study_participants, study_actions, study_event_log et helpers internes par défaut.


O-I03
FERMÉ — PostgREST pour CRUD propriétaire simple ; RPC PostgreSQL pour opérations atomiques / permissions complexes ; Edge Functions uniquement pour secrets, appels externes, Web Push et tâches serveur spécifiques.


O-I04
FERMÉ POUR MVP — séance date+heure : un rappel unique 30 minutes avant, toggle global ; pas de personnalisation du délai. Les séances À placer/jour uniquement restent dans À faire sans push supplémentaire.


O-I05
FERMÉ — Supabase CLI + pgTAP via supabase test db pour SQL, contraintes, RPC et RLS.


O-I06
FERMÉ POUR MVP — technical_events nettoyés + logs Supabase/Netlify/Edge Functions. Pas de Sentry ou télémétrie externe par défaut.


O-I07
RESTE OUVERT — configuration exacte CSP après connaissance des dépendances finales.


O-I08
FERMÉ — développement local via Supabase CLI + deux projets cloud : staging synthétique et production. Pas de Supabase Branching sur l’architecture Free ; les migrations restent la source de vérité.


O-I09
FERMÉ — hard delete par défaut ; soft delete uniquement lorsqu’un besoin fonctionnel/légal précis et documenté le justifie.


O-I10
RESTE CONDITIONNEL — aucun agrégat matérialisé admin avant mesure d’un besoin de performance réel.


Les décisions fermées ci-dessus doivent être reprises telles quelles dans les futures issues. Les seuls points encore ouverts restent différés jusqu’au moment où les informations nécessaires existent.


11. Évolutions explicitement REPORTÉES


R-E01
Intégrations Strava/Garmin/Apple Health/montres.


R-E02
GPS continu.


R-E03
Application native séparée.


R-E04
Séance ensemble avancée.


R-E05
Messagerie complète.


R-E06
Gamification avancée.


R-E07
Vue calendrier historique.


R-E08
Récurrence automatique complexe.


R-E09
Analytics avancé non requis H1/H2.


R-E10
Gestion avancée appareils/sessions.


12. Points à surveiller après Figma


F01
Tout objet affiché doit exister dans modèle de données.


F02
Aucun écran ne doit demander une donnée volontairement exclue.


F03
Les maquettes sociales doivent correspondre aux permissions serveur.


F04
Le mode admin doit respecter pseudonymisation.


F05
Les textes de confidentialité visibles doivent correspondre aux règles privacy.


F06
Les états offline ne doivent jamais simuler une synchro.


F07
Les écrans de tendances doivent montrer les preuves.


F08
Les maquettes Study ne doivent pas réintroduire questionnaire final / hebdomadaire externe.


F09
La DA ne doit pas transformer Myrte en app performance/fitness générique.


F10
Le logo ne doit pas suggérer médicalisation ou compétition.


13. État du pack design


Le dossier « Myrte — Pack audit UX / DA / Logo — PRÉPARATION » existe.


IMPORTANT :
ses fichiers 10–20 sont des snapshots.
Plusieurs sources maîtres ont évolué depuis leur première copie, notamment :
- Synthèse passée v1.1 ;
- privacy ;
- sécurité ;
- protocole Study nettoyé ;
- issue qualité web.


Le pack n’est donc volontairement PAS PRÊT À ENVOYER.


Avant transmission :
- supprimer/remplacer les snapshots obsolètes ;
- recopier les sources maîtres ;
- vérifier manifest ;
- passer checklist 03 à PRÊT À ENVOYER.


14. Conclusion de la revue


Aucun blocage fonctionnel majeur restant n’a été identifié avant l’audit design.


Les véritables points encore ouverts se répartissent maintenant clairement en :
- design à auditer ;
- détails d’implémentation à décider au code ;
- validations juridiques/organisationnelles avant étude ;
- évolutions post-MVP.


Il n’est plus utile d’ajouter de nouvelles fonctionnalités avant l’audit UX/DA/logo.


La prochaine étape logique est :
1. figer cette revue comme registre ;
2. rafraîchir le pack quand l’utilisateur décide d’envoyer l’audit ;
3. récupérer le retour de l’IA design ;
4. arbitrer ;
5. Figma ;
6. revue Figma ↔ modèle ↔ sécurité ;
7. développement.