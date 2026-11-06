# Copie documentaire — Myrte — Synthèse pré-Figma — v1.1

Source modifiable : https://docs.google.com/document/d/146DdUI0GrGeSSRbVbsrQTFS5bCn3B2ADQGkF9zsPzKA/edit

Version historique de référence. Ne pas confondre avec la version fonctionnelle `dev` ni avec le protocole de 4 semaines.

---

﻿MYRTE — SYNTHÈSE PRÉ-FIGMA — v1.1


Statut : synthèse opérationnelle consolidée avant audit design
Date : 5 octobre 2026
Source de vérité détaillée : « Myrte — Cahier des charges fonctionnel — v0.2 — pré-Figma »


1. Positionnement


Myrte aide des adultes qui commencent, reprennent ou ont du mal à stabiliser une activité physique à construire une pratique compatible avec leur quotidien.


Principe central :
observer → comprendre → ajuster.


Myrte n’est ni un programme d’entraînement prescriptif, ni une application médicale, ni un outil de performance avancée, ni un réseau social public.


2. Hypothèses


H1 — Comparer ce qui était prévu, ce qui a réellement été réalisé et le contexte des écarts peut aider l’utilisateur à comprendre son fonctionnement et à adapter lui-même son organisation.


H2 — Un petit cercle social choisi peut soutenir la motivation et la continuité de la pratique grâce aux encouragements et au soutien perçu, sans nécessiter une logique de compétition.


3. Noyau MVP — H1


- pourquoi personnel et objectif ;
- minimum réaliste et rythme normal ;
- planning hebdomadaire souple ;
- trois niveaux de planification : jour + heure, jour uniquement, à placer dans la semaine ;
- création / modification / déplacement d’une séance ;
- résultat final : réalisée comme prévu, réalisée avec adaptation ou annulée ;
- déplacement / report traité comme événement d’organisation et non comme résultat final ;
- séance spontanée distincte et légitime ;
- raison principale + raisons secondaires facultatives + précision libre ;
- Feeling Scale -5 à +5 uniquement lorsqu’une activité a réellement eu lieu ;
- historique ;
- bilan hebdomadaire court ;
- tendances explicables ;
- ajustement uniquement décidé par l’utilisateur.


4. Noyau MVP — H2


- Cercle facultatif ;
- Amis et Amis proches ;
- relation uniquement après acceptation ;
- encouragement simple ;
- demande volontaire d’encouragement ;
- activité récente non algorithmique ;
- partage maîtrisé par groupe puis exceptions individuelles lorsque nécessaire ;
- aucun classement, score social ou compétition ;
- notifications push sociales limitées aux interactions directement adressées.


Extension niveau C :
- proposition de séance ensemble ;
- liaison avancée entre deux séances ;
- interactions sociales plus riches.


5. Confidentialité


Par défaut :
- Amis : visibilité limitée principalement aux activités réalisées ;
- Amis proches : possibilité de voir davantage, notamment certaines séances prévues selon les réglages ;
- ressenti, raisons détaillées et objectif : partage uniquement par choix explicite ;
- pourquoi personnel, notes libres, bilans complets et tendances complètes : privés dans le MVP.


Le droit de voir une information et le droit de recevoir une notification sont distincts.


Le partage de progression par rapport au rythme personnel est retiré du MVP afin d’éviter une lecture sociale de performance.


6. Navigation


Mobile :
- Accueil ;
- Ma semaine ;
- Suivi ;
- Cercle.


Profil / Paramètres via l’en-tête.


Pendant l’étude :
- pas de cinquième onglet permanent sur mobile ;
- accès Étude temporaire via l’en-tête / Paramètres ;
- les actions attendues peuvent remonter dans « À faire » sur l’Accueil ;
- entrée Étude possible dans la navigation latérale desktop.


7. Écrans structurants


- Authentification ;
- Onboarding ;
- Accueil ;
- Ma semaine ;
- création de séance ;
- fiche séance unique ;
- saisie post-séance ;
- Suivi > Historique ;
- Suivi > Bilans ;
- Suivi > Tendances ;
- Cercle ;
- fiche d’une relation ;
- Confidentialité ;
- Notifications ;
- Profil / Paramètres ;
- Mes activités ;
- Compte et sécurité ;
- Mes données ;
- Application / PWA ;
- Étude ;
- Aide / pages légales / états système.


8. Design et identité


Direction :
- moderne, calme, humaine, identifiable ;
- violet Myrte comme couleur d’action principale ;
- orange comme accent ponctuel ;
- majorité de surfaces neutres ;
- pas de dégradés bleu-violet décoratifs ;
- pas de glow, glassmorphism gratuit, blobs, illustrations 3D génériques ou statistiques fictives ;
- clair + sombre dès le départ ;
- WCAG 2.2 AA visé ;
- mobile-first mais vraie adaptation desktop ;
- navigation clavier et focus visibles ;
- feedback systématique après actions importantes ;
- confirmations proportionnées au risque.


Repère de couleur :
60-30-10 peut aider à équilibrer l’écran mais ne doit pas être appliqué mécaniquement.


9. Logo


Le logo doit évoquer :
- mouvement souple ;
- autonomie ;
- adaptation ;
- progression non linéaire ;
- calme ;
- proximité humaine.


À éviter :
- coureur générique ;
- cœur / feuille / haltère / chronomètre ;
- look médical ;
- cerveau / IA / étincelles ;
- dégradé obligatoire ;
- détails fins.


Livrables attendus :
- SVG ;
- symbole seul ;
- logotype ;
- horizontal ;
- monochrome ;
- clair / sombre ;
- favicon ;
- PWA 192 et 512 ;
- maskable ;
- tests à petite taille ;
- zone de protection.


10. PWA et notifications


Myrte reste utilisable dans le navigateur mais doit être facilement installable.


Prévoir :
- manifest complet ;
- icônes PWA ;
- installation guidée selon les capacités du navigateur ;
- état Installée / Non installée ;
- mise à jour sans interrompre une saisie ;
- Web Push avec pré-demande explicative avant permission système ;
- rappels personnels simples ;
- rappel de bilan ;
- interactions sociales adressées.


Hors ligne :
- cache de l’interface ;
- conservation raisonnable des brouillons ;
- indication claire d’une donnée non synchronisée ;
- aucune fausse confirmation serveur ;
- pas d’offline-first complet dans le MVP.


11. Desktop


Le desktop n’est pas un mobile étiré.


Direction :
- navigation latérale ;
- contenu central à largeur maîtrisée ;
- panneau contextuel droit lorsque pertinent ;
- mêmes concepts et vocabulaire qu’en mobile ;
- Ma semaine reste une liste structurée et non une grille horaire ;
- pas de vue calendrier Historique dans le MVP.


12. Activités initiales


- marche / randonnée ;
- course ;
- vélo ;
- renforcement / musculation ;
- fitness / cours collectif ;
- natation ;
- sport collectif ;
- sport de raquette ;
- danse ;
- sport de combat ;
- mobilité / yoga ;
- autre / activité personnalisée.


13. Périmètre reporté


- GPS continu ;
- Strava / Garmin / Apple Health / montres ;
- application native séparée ;
- programmes d’entraînement prescriptifs ;
- réseau social public ;
- messagerie complète ;
- classements / compétition ;
- gamification avancée ;
- calendrier secondaire Historique ;
- note de motivation 1–5 ;
- gestion avancée des appareils ;
- offline-first complet ;
- récurrence automatique complexe ;
- analyses avancées non nécessaires à H1/H2.


14. Décisions pré-Figma désormais arbitrées


- tendances : règles produit fixées et versionnées ;
- microcopie de référence fixée ;
- stack React / Vite / TypeScript + Supabase retenue ;
- backend principal via Data API / RPC / RLS ; Edge Functions secondaires ;
- Web Push standard + VAPID retenu ;
- brouillons IndexedDB / Dexie 7 jours ;
- protocole externe limité au T0, avec bilan hebdomadaire natif et trois entretiens ;
- interface admin desktop ajoutée ;
- privacy-by-design et sécurité applicative spécifiées.


Les points encore non finalisés concernent surtout le pré-lancement : responsable du traitement, bases légales, durées de conservation finales, contact/DPO, sous-traitants définitifs, nom de domaine, et validation institutionnelle des documents participant.


15. Parcours prioritaires à prototyper


P1 — Première prise en main.
P2 — Organiser une semaine flexible.
P3 — Renseigner la réalité.
P4 — Comprendre et ajuster avec le bilan.
P5 — Comprendre une tendance.
P6 — Soutien social.
P8 — Contrôle de la confidentialité.
P9 — Mode Étude.


P7 « activité ensemble » est optionnel niveau C et ne doit pas retarder le prototype principal.


16. Critères de sortie avant développement


Avant de coder le produit principal :
- audit UX / UI / accessibilité réalisé ;
- logo / DA validés ou clairement temporaires ;
- tokens et composants Figma stabilisés ;
- parcours prioritaires cliquables ;
- mobile, desktop, clair et sombre couverts ;
- états vides / chargement / erreur / offline prévus ;
- modèle de données défini ;
- stack et authentification choisies ;
- règles d’accès serveur définies ;
- stratégie PWA / push définie ;
- instrumentation du protocole définie.


17. Règle de gouvernance


À partir de ce jalon, toute nouvelle fonctionnalité est une évolution candidate. Elle ne rentre dans le MVP que si elle sert directement H1, H2 ou une exigence minimale d’utilisabilité, accessibilité, sécurité ou recherche.




18. Décisions finales avant Figma


Tendances : fenêtre glissante de 6 semaines, minimum 21 jours d’usage. Raison récurrente à partir de 3 occurrences sur au moins 2 semaines. Contexte de planification à partir de 4 situations comparables dont au moins 3 suivent le même motif. Toujours montrer les occurrences utilisées et ne jamais présenter cette règle comme un seuil scientifique validé.


Microcopie : vouvoiement, ton calme et factuel. Les termes de référence sont « À placer », « À renseigner », « Réalisée comme prévu », « Réalisée avec adaptation », « Déplacée », « Annulée », « Observation », « Minimum réaliste » et « Rythme normal ». Pas de vocabulaire d’échec ou de culpabilisation.


Stack : React + TypeScript + Vite, React Router, TanStack Query, React Hook Form + Zod, primitives accessibles non stylées lorsque nécessaire, design tokens CSS. Backend principal Supabase via Data API/PostgREST + RPC PostgreSQL + RLS ; Edge Functions seulement pour secrets, appels externes et tâches spécifiques. Frontend Netlify. Auth MVP par e-mail + mot de passe avec vérification, SMTP Resend via le domaine du projet.


PWA / Push : vite-plugin-pwa en injectManifest avec service worker personnalisé, mises à jour par prompt. Web Push standard avec VAPID, abonnements par installation, Edge Function d’envoi et Cron toutes les 5 minutes pour les rappels dus.


Brouillons : IndexedDB via Dexie. Conservation limitée aux saisies non enregistrées, expiration après 7 jours, suppression après sauvegarde ou déconnexion. Pas d’offline-first complet ni de cache persistant des données sociales / historiques.


Recherche : un formulaire externe T0 pour notice + consentements + questionnaire initial. Aucun formulaire hebdomadaire externe. Trois entretiens : initial, 4–6 semaines, 8–12 semaines. Le bilan hebdomadaire est natif dans Myrte. Aucun questionnaire final externe supplémentaire dans le protocole actuel.


État : ces décisions ne bloquent plus Figma.


19. Consolidation technique, admin, privacy et sécurité — 5 octobre 2026


Administration :
- application admin desktop séparée ;
- suivi cohorte / participants / H1 / H2 / Étude / exports / technique ;
- participant_code privilégié ;
- pas d’accès général aux messages ou textes privés ;
- MFA aal2 obligatoire avant données réelles.


Données / backend :
- modèle métier et schéma Supabase documentés ;
- séance déplacée = même session ;
- vues sociales minimales ;
- RLS + GRANT gérés ensemble ;
- vues exposées security_invoker=true ;
- schéma private pour données internes lorsque pertinent ;
- fonctions SECURITY DEFINER exceptionnelles et testées.


Privacy :
- Myrte ne sollicite pas diagnostic, pathologie, traitement ou autre donnée médicale détaillée ;
- la raison explicite « douleur / gêne / état physique » est retirée ;
- formulation générale : « Je ne me sentais pas en condition » ;
- textes libres exclus des analytics et des vues admin globales ;
- pseudonymisé ≠ anonymisé ;
- notice/consentement préparés mais non diffusables avant validation institutionnelle.


Sécurité :
- threat model dédié ;
- aucun secret frontend ;
- service worker sans cache Data API/Auth/RPC ;
- CSP / anti-clickjacking / headers sécurité ;
- backups chiffrés et restauration testée ;
- compte admin protégé par MFA ;
- tests négatifs RLS obligatoires.


Architecture projet :
- monorepo pnpm ;
- apps/web + apps/admin ;
- GitHub Actions ;
- dev = staging, main = production ;
- migrations Supabase comme source de vérité DB ;
- jeu de données synthétique commun à Figma/QA/tests/démo.


Pré-production :
- une issue maître future « Audit qualité web — YYYY-MM-DD » est obligatoire avant expérimentation réelle / production ;
- l’audit ne corrige pas le code pendant l’observation ;
- aucun P0 sécurité/qualité ne peut rester ouvert au Go final.


20. État pré-audit design


Les décisions fonctionnelles, métier, backend, sécurité, privacy, QA, déploiement et instrumentation nécessaires avant Figma sont suffisamment définies.


La prochaine phase n’est plus d’ajouter des fonctions : elle consiste à auditer la cohérence globale, puis à faire auditer UX/UI/DA/logo et construire Figma.


Après Figma, une revue écrans ↔ données ↔ permissions sera faite avant migrations SQL et développement.