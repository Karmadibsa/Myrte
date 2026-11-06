# Copie documentaire — Myrte — Threat model et sécurité applicative — v0.1

Source modifiable : https://docs.google.com/document/d/1qjsiCfJNCnDU_R1cBrksdgSsTw9LT-E36TEVhWc5wGs/edit

Version historique de référence. Ne pas confondre avec la version fonctionnelle `dev` ni avec le protocole de 4 semaines.

---

﻿MYRTE — THREAT MODEL ET SÉCURITÉ APPLICATIVE — v0.1


Statut : référence sécurité avant migrations SQL et développement
Date : 5 octobre 2026


Références de travail vérifiées en octobre 2026 :
- OWASP Top 10:2025 ;
- Supabase — Row Level Security ;
- Supabase — Securing your API / Securing your data ;
- Supabase — Multi-Factor Authentication ;
- Supabase — Production Checklist / Shared Responsibility Model ;
- CNIL — Guide de la sécurité des données personnelles.


1. Objectif


Identifier les menaces réalistes pour Myrte avant d’écrire le code, puis associer chaque menace à :
- une protection ;
- un contrôle technique ;
- un test ;
- un niveau de priorité.


Le but n’est pas d’éliminer tout risque théorique, mais d’éviter les erreurs qui exposeraient :
- les données personnelles ;
- les données de recherche ;
- les données sociales ;
- l’interface admin ;
- les sauvegardes ;
- les secrets ;
- la disponibilité de l’expérimentation.


2. Méthode


Approche inspirée de STRIDE + OWASP Top 10:2025.


Catégories suivies :
- usurpation / authentification ;
- altération ;
- répudiation / audit ;
- divulgation ;
- déni de service ;
- élévation de privilèges ;
- mauvaise configuration ;
- supply chain ;
- injections ;
- conditions exceptionnelles / incohérences transactionnelles.


3. Échelle de priorité


CRITIQUE
Une exploitation peut exposer massivement les données, donner un accès admin ou contourner systématiquement les droits.


HAUTE
Atteinte significative à un compte, à plusieurs données privées ou à l’intégrité de l’étude.


MOYENNE
Impact limité, exploitation plus difficile ou fonction secondaire.


FAIBLE
Risque réel mais faible impact dans le MVP ; à surveiller sans retarder le noyau.


4. Actifs à protéger


A01 — Comptes utilisateurs.
A02 — JWT / sessions Auth.
A03 — Données séances / bilans / tendances.
A04 — Textes libres.
A05 — Données sociales.
A06 — Permissions de partage.
A07 — Codes participant et données recherche.
A08 — Correspondance identité ↔ participant, conservée séparément.
A09 — Compte admin.
A10 — Exports admin / recherche.
A11 — Backups.
A12 — Clés service_role.
A13 — VAPID private key.
A14 — Resend / SMTP secrets.
A15 — Code source / migrations.
A16 — Disponibilité Supabase / Netlify.
A17 — Intégrité des versions testées.
A18 — Brouillons locaux IndexedDB.


5. Frontières de confiance


TB01 Navigateur utilisateur ↔ Netlify.
TB02 Navigateur utilisateur ↔ Supabase Auth.
TB03 Navigateur utilisateur ↔ Data API / RPC.
TB04 Navigateur admin ↔ Data API / RPC admin.
TB05 Edge Function ↔ PostgreSQL.
TB06 Edge Function ↔ Web Push / Resend.
TB07 GitHub Actions ↔ Netlify / Supabase.
TB08 Supabase production ↔ backup externe.
TB09 Google Forms / protocole ↔ fichier de correspondance recherche.
TB10 Service Worker ↔ cache local.


Toute traversée d’une frontière implique :
- authentification quand nécessaire ;
- autorisation ;
- validation d’entrée ;
- limitation des données retournées ;
- gestion d’erreur.


6. Règle de base Supabase


La documentation Supabase actuelle impose de raisonner avec DEUX couches :
- GRANT PostgreSQL : l’opération est-elle accessible au rôle ?
- RLS : sur quelles lignes ?


Une policy RLS n’annule pas un GRANT trop large.


Décision Myrte :
- privilèges explicitement accordés ;
- révocation des privilèges inutiles pour anon / authenticated ;
- RLS activée sur toute table exposée ;
- tests allow + deny pour chaque opération exposée.


7. Menace T01 — Broken Access Control / RLS incorrecte


Priorité : CRITIQUE.


Scénario :
un utilisateur modifie un UUID dans une requête ou appelle directement l’API Supabase et lit la séance, le bilan, le ressenti ou les permissions d’un autre utilisateur.


Causes possibles :
- RLS oubliée ;
- policy trop large ;
- grant inutile ;
- fonction SECURITY DEFINER mal écrite ;
- vue privilégiée.


Protections :
- deny-by-default ;
- RLS sur toute table exposée ;
- grants minimaux ;
- ownership via auth.uid() ;
- aucune sécurité uniquement React ;
- tests négatifs.


Tests :
- A ne lit pas B ;
- A ne modifie pas B ;
- anon = refus ;
- relation sans permission = refus ;
- relation removed = refus ;
- block = refus.


Gate :
aucune expérimentation si un seul test critique de ce type échoue.


8. Menace T02 — Vue PostgreSQL qui contourne RLS


Priorité : CRITIQUE.


Point technique :
les vues PostgreSQL peuvent s’exécuter avec les droits de leur propriétaire et contourner les RLS des tables sous-jacentes si elles sont créées sans protection adaptée.


Décision :
toute vue exposée à anon/authenticated doit :
- utiliser security_invoker = true sous PostgreSQL 15+ ;
OU
- être placée dans un schéma non exposé ;
OU
- être remplacée par une RPC strictement contrôlée.


Interdit :
créer une vue admin/sociale avec le rôle postgres puis faire simplement GRANT SELECT authenticated.


Tests :
- inspecter toutes les vues en CI ;
- vérifier security_invoker ;
- tester les mêmes accès négatifs que sur les tables.


9. Menace T03 — Fonction SECURITY DEFINER dangereuse


Priorité : CRITIQUE.


Risque :
une fonction créée par un rôle privilégié peut contourner RLS.


Protections obligatoires :
- SECURITY DEFINER uniquement si justifié ;
- search_path fixé explicitement ;
- noms de schémas qualifiés ;
- paramètres validés ;
- vérification auth.uid() ;
- vérification rôle / relation / ownership ;
- revoke execute from public ;
- grant execute uniquement aux rôles nécessaires ;
- pas de SQL dynamique sauf nécessité forte.


Test :
appeler chaque RPC avec :
- owner ;
- autre user ;
- anon ;
- user bloqué ;
- user non admin.


10. Menace T04 — fuite service_role / secret Supabase


Priorité : CRITIQUE.


Scénarios :
- variable VITE_* mal nommée ;
- secret commité ;
- secret imprimé dans build/log ;
- service_role utilisée dans navigateur.


Protections :
- service_role serveur uniquement ;
- secret scanning GitHub ;
- aucun VITE_SERVICE_ROLE ;
- grep CI bundle ;
- .env.* ignorés ;
- rotation immédiate après fuite ;
- revue Netlify env.


Test CI :
échouer si chaîne / nom interdit détecté dans dist ou source frontend.


11. Menace T05 — Compte admin compromis


Priorité : CRITIQUE.


Décision renforcée :
MFA devient OBLIGATOIRE pour tout rôle admin avant expérimentation, pas seulement recommandé.


Supabase Auth expose le niveau aal2 après deuxième facteur.


Protections :
- TOTP / MFA ;
- politiques restrictives exigeant aal2 pour ressources admin ;
- session admin limitée ;
- réauth / challenge pour exports complets, suppressions et changements de statut sensibles ;
- pas de compte admin partagé ;
- admin_roles server-side ;
- audit log.


Test :
admin aal1 → aucune donnée sensible.
admin aal2 + rôle valide → accès autorisé.


12. Menace T06 — rôle admin dans metadata modifiable


Priorité : CRITIQUE.


Interdit :
utiliser raw_user_meta_data pour un rôle / autorisation, car l’utilisateur peut modifier ses métadonnées utilisateur.


Décision :
les rôles admin vivent dans admin_roles / éventuellement app_metadata contrôlée serveur, jamais user_metadata.


Même si app_metadata est utilisée comme accélérateur :
la DB reste la source d’autorité pour les opérations sensibles.


13. Menace T07 — Prise de contrôle d’un compte utilisateur


Priorité : HAUTE.


Vecteurs :
- mot de passe faible ;
- phishing ;
- e-mail compromis ;
- session volée.


Protections :
- exigences mot de passe Supabase raisonnables ;
- vérification e-mail ;
- reset sécurisé ;
- pas d’énumération de compte ;
- possibilité future MFA utilisateur si souhaitée ;
- actions sensibles avec confirmation ;
- révocation session après changement mot de passe selon capacités Auth.


MFA n’est pas obligatoire pour tous les utilisateurs du MVP afin de ne pas alourdir l’expérience, mais doit rester activable si coût UX acceptable.


14. Menace T08 — XSS via textes libres


Priorité : HAUTE.


Sources :
- why ;
- objectif ;
- note ;
- bilan ;
- message social ;
- label activité personnalisée.


Protections :
- React échappe le texte par défaut ;
- ne jamais utiliser dangerouslySetInnerHTML pour du contenu utilisateur ;
- validation longueur ;
- aucune interprétation Markdown/HTML dans le MVP ;
- sanitation si une future fonction riche l’exige ;
- CSP restrictive.


Tests :
chaînes avec <script>, attributs HTML, SVG, URL javascript: affichées comme texte ou rejetées.


15. Menace T09 — CSP / sécurité navigateur insuffisante


Priorité : HAUTE.


Netlify doit envoyer des headers de sécurité.


Cible :
- Content-Security-Policy ;
- frame-ancestors 'none' ;
- object-src 'none' ;
- base-uri 'self' ;
- X-Content-Type-Options: nosniff ;
- Referrer-Policy restrictive ;
- Permissions-Policy minimale ;
- HTTPS / HSTS lorsque domaine final stable.


Déployer CSP en Report-Only sur staging si nécessaire avant enforcement.


connect-src doit autoriser seulement les endpoints nécessaires.


16. Menace T10 — cache PWA de données privées


Priorité : CRITIQUE.


Risque :
Workbox / service worker met en cache une réponse Supabase ou un écran contenant des données personnelles.


Décision :
le service worker met en cache :
- app shell ;
- assets statiques versionnés.


Il ne met PAS en cache :
- réponses Data API ;
- Auth ;
- RPC ;
- données sociales ;
- admin ;
- export ;
- réponses d’étude.


Pour les endpoints Supabase/authenticated :
NetworkOnly ou absence explicite de runtime cache.


Test :
ouvrir données privées, logout/offline, vérifier qu’elles ne réapparaissent pas via Cache Storage.


17. Menace T11 — IndexedDB sur appareil partagé


Priorité : HAUTE.


Risque :
un brouillon reste local après logout ou changement de compte.


Protections :
- clé user_id + type ;
- purge logout ;
- purge account switch ;
- purge delete account ;
- TTL 7 jours ;
- pas d’historique complet local ;
- pas de social cache persistant ;
- ne pas considérer IndexedDB comme coffre chiffré.


Test :
utilisateur A crée brouillon → logout → B login → B ne voit rien.


18. Menace T12 — invitation volée / devinée


Priorité : MOYENNE à HAUTE.


Protections :
- token aléatoire à forte entropie ;
- hash serveur seulement ;
- expiration 7 jours ;
- max_uses ;
- révocation ;
- aucun identifiant séquentiel ;
- HTTPS ;
- confirmation du profil avant accepter.


Ne jamais accepter une relation automatiquement uniquement en ouvrant un lien.


19. Menace T13 — énumération sociale


Priorité : MOYENNE.


Risque :
scraper des utilisateurs via recherche de pseudo.


Protections :
- correspondance exacte uniquement ;
- pas d’autocomplete public ;
- rate limit / cooldown ;
- réponse minimale ;
- blocage respecté ;
- pas de recherche par e-mail.


20. Menace T14 — abus social / spam


Priorité : MOYENNE.


Vecteurs :
- demandes d’amis répétées ;
- demandes de soutien ;
- encouragements spam.


Protections :
- relation acceptée avant interactions ;
- block ;
- cooldown ;
- limite raisonnable par période ;
- refus / retrait ;
- notifications configurables.


Pas besoin d’un système anti-abus industriel pour 10–50 testeurs, mais les primitives doivent exister.


21. Menace T15 — IDOR sur exports / deep links


Priorité : HAUTE.


Risque :
modifier participant_code / export ID / session ID dans URL.


Protections :
- l’ID dans l’URL n’accorde jamais le droit ;
- authorization serveur à chaque lecture ;
- URLs admin ne contiennent pas d’information sensible inutile ;
- exports générés pour l’admin courant uniquement.


22. Menace T16 — export admin perdu / partagé


Priorité : HAUTE.


Protections :
- MFA aal2 ;
- confirmation ;
- audit ;
- export pseudonymisé par défaut ;
- téléchargement direct, pas de lien public permanent ;
- aucun stockage serveur durable sauf nécessité ;
- nom de fichier sans identité ;
- avertissement sur stockage local.


Si export complet exceptionnel :
marquage « données sensibles — accès restreint ».


23. Menace T17 — backup volé


Priorité : CRITIQUE.


Protections :
- chiffrement fort ;
- clé séparée ;
- stockage non public ;
- rétention ;
- accès limité ;
- checksum ;
- restauration testée ;
- aucun dump dans Git / artifact CI public.


24. Menace T18 — fuite via logs


Priorité : HAUTE.


Interdit :
- body complet de formulaire ;
- JWT ;
- auth headers ;
- texte libre ;
- endpoints Push complets si non nécessaires ;
- message social.


Autorisé :
- error_code ;
- timestamp ;
- app_version ;
- route logique ;
- user_id technique strictement nécessaire.


25. Menace T19 — SQL / injection


Priorité : HAUTE.


Protections :
- Supabase client / PostgREST paramétré ;
- fonctions SQL avec paramètres ;
- éviter SQL dynamique ;
- jamais concaténer une valeur utilisateur dans une requête brute ;
- aucune construction ORDER BY / identifier non allowlistée.


Les activités personnalisées et textes restent des valeurs, jamais du SQL.


26. Menace T20 — dépendance compromise / supply chain


Priorité : HAUTE.


OWASP Top 10:2025 place les défaillances de supply chain parmi les risques majeurs.


Protections :
- pnpm lockfile ;
- peu de dépendances ;
- GitHub dependency alerts ;
- Dependabot/Renovate contrôlé ;
- pas d’auto-merge majeur pendant étude ;
- npm scripts de paquets évalués avec prudence ;
- secret scanning ;
- mises à jour de sécurité prioritaires.


27. Menace T21 — build / CI compromis


Priorité : HAUTE.


Protections :
- GitHub permissions minimales ;
- secrets par environnement ;
- PR checks ;
- pas d’exécution d’un code non approuvé avec secrets production ;
- environnements GitHub protégés pour production ;
- approbation manuelle deployment critique.


28. Menace T22 — staging / production confondus


Priorité : HAUTE.


Protections :
- projets Supabase distincts si possible ;
- couleurs/badges environnement admin ;
- noms explicites ;
- env vars séparées ;
- jamais de seed sur production ;
- commande de migration production distincte ;
- script destructif refuse prod sans confirmation forte.


29. Menace T23 — Web Push abusé


Priorité : HAUTE.


Protections :
- VAPID private server-only ;
- subscription liée au user ;
- serveur vérifie destinataire ;
- payload minimal ;
- pas de raison / Feeling ;
- suppression subscription 404/410 ;
- idempotency ;
- rate limit ;
- deep links allowlistés.


30. Menace T24 — deep link malveillant


Priorité : MOYENNE.


Un payload Push / invitation ne fournit jamais une URL arbitraire directement ouverte.


Décision :
utiliser des route IDs internes allowlistés :
- /week
- /review/...
- /circle/...
- /study/...


Pas de redirection externe fournie par l’utilisateur.


31. Menace T25 — Realtime expose des lignes privées


Priorité : HAUTE.


Décision :
- Realtime désactivé sur tables sensibles par défaut ;
- n’activer que les tables / événements nécessaires ;
- authorization testée ;
- admin préfère polling 30–60 s au départ.


Aucune publication « toutes les tables ».


32. Menace T26 — vue sociale retourne trop de colonnes


Priorité : CRITIQUE.


Même si viewer a droit à activity_type, il ne doit pas recevoir intention_note, reasons ou feeling et compter sur React pour les cacher.


Décision :
- DTO / vue / RPC minimale par cas ;
- sélectionner explicitement les colonnes ;
- aucune SELECT * dans API sociale.


33. Menace T27 — suppression de compte incomplète


Priorité : HAUTE.


Risque :
compte supprimé mais Push, partage ou identifiant reste actif.


Protections :
- delete_account_data transactionnelle / orchestrée ;
- révocation Auth ;
- purge Push ;
- relations ;
- données produit ;
- traitement recherche ;
- idempotence ;
- test complet.


34. Menace T28 — condition exceptionnelle / écriture partielle


Priorité : HAUTE.


Exemple :
Session result enregistré mais reason échoue.


Protection :
RPC transactionnelles.


Opérations atomiques :
- record result ;
- reschedule ;
- accept friend ;
- delete account autant que possible ;
- change sharing critique.


OWASP 2025 inclut explicitement la mauvaise gestion des conditions exceptionnelles comme risque.


35. Menace T29 — quota / déni de service


Priorité : MOYENNE.


Pour 10–50 utilisateurs, risque surtout lié à :
- bug boucle de requêtes ;
- abus social ;
- polling trop fréquent ;
- Cron incorrect ;
- bot Auth.


Protections :
- TanStack Query correctement configuré ;
- pas de refetch infini ;
- rate limits ;
- polling admin 30–60 s ;
- budgets / alertes fournisseur ;
- CAPTCHA seulement si abus observé ;
- spend cap si plan le permet.


36. Menace T30 — mauvais CORS compris comme sécurité


Priorité : MOYENNE.


CORS aide à limiter les appels navigateur mais ne remplace jamais :
- Auth ;
- RLS ;
- permission.


Toute Edge Function valide JWT / rôle / ownership même si Origin est autorisée.


37. Menace T31 — CSRF


Priorité : FAIBLE à MOYENNE dans l’architecture actuelle.


Supabase JS utilise des tokens Bearer gérés côté client plutôt qu’une auth classique fondée uniquement sur cookies cross-site.


Le risque principal reste XSS / vol de token.


Si une future architecture passe à des cookies HttpOnly gérés serveur :
réévaluer explicitement CSRF / SameSite / token anti-CSRF.


38. Menace T32 — clickjacking


Priorité : MOYENNE.


Protection :
CSP frame-ancestors 'none'.


Particulièrement important pour :
- login ;
- partage ;
- admin ;
- suppression.


39. Menace T33 — données recherche incorrectement attribuées


Priorité : HAUTE pour l’intégrité scientifique.


Protections :
- participant_code unique ;
- mapping séparé ;
- app_version ;
- event whitelist ;
- transaction / FK ;
- export test ;
- pas de changement manuel arbitraire depuis admin.


40. Menace T34 — admin modifie les données participant


Priorité : HAUTE.


Décision :
l’admin n’a pas de CRUD général sur Sessions.


L’admin peut :
- gérer étapes étude ;
- exporter ;
- traiter opérations explicitement prévues.


Il ne peut pas « corriger » l’activité d’un participant pour arranger les données.


41. Menace T35 — autorisation basée sur JWT périmé


Priorité : MOYENNE.


Les claims JWT peuvent ne pas refléter immédiatement une modification serveur.


Décision :
- rôles critiques vérifiés DB ;
- block / friendship / sharing vérifiés en tables au moment de l’opération ;
- ne pas mettre les relations sociales dans un claim JWT ;
- app_metadata éventuel uniquement pour signal secondaire, pas pour relation dynamique.


42. Schémas PostgreSQL recommandés


Décision avant migrations :


public :
tables produit exposables via Data API avec RLS/grants stricts.


private :
tables qui n’ont aucune raison d’être directement appelées par le navigateur.


Candidats private :
- admin_roles ;
- admin_audit_log ;
- technical_events ;
- notification_jobs ;
- invite_tokens hash si accès seulement RPC ;
- study_event_log ;
- secrets / helpers internes éventuels.


Pour study_participants / study_actions :
préférer private + fonctions/vues contrôlées si cela reste simple.


Objectif :
réduire la surface Data API, pas seulement ajouter des policies.


43. Vues — règle obligatoire


Toute vue accessible au navigateur :
- security_invoker=true ;
- columns explicites ;
- grants explicites ;
- test RLS.


Les vues admin peuvent rester non exposées et être interrogées via une RPC contrôlée.


44. Fonctions — règle obligatoire


Par défaut :
SECURITY INVOKER.


SECURITY DEFINER :
uniquement lorsqu’un besoin clair existe.


Pour chaque DEFINER :
- justification ;
- search_path ;
- owner approprié ;
- grants ;
- tests négatifs ;
- aucune donnée excessive retournée.


45. MFA admin — décision finale


Avant données réelles :
- enrollment TOTP obligatoire ;
- session aal2 obligatoire pour data admin ;
- actions critiques peuvent demander un challenge récent.


Le frontend ne décide pas seul du niveau.
Les policies / RPC vérifient aal2.


46. Politique de headers


Préparer netlify.toml / _headers versionné.


Minimum :
- CSP ;
- nosniff ;
- referrer policy ;
- permissions policy ;
- frame-ancestors ;
- HSTS après validation domaine.


Le même principe s’applique à web et admin, avec CSP admin potentiellement plus stricte.


47. Politique de dépendances


Avant ajout d’un package :
- besoin réel ;
- maintenance active ;
- taille / surface ;
- licence acceptable ;
- vulnérabilités connues ;
- éviter alternatives obscures pour fonctions simples.


48. Tests sécurité automatisés


SEC-AUTO-01
Supabase test db / tests RLS.


SEC-AUTO-02
Tests permissions social.


SEC-AUTO-03
Tests admin aal1/aal2.


SEC-AUTO-04
Tests fonctions DEFINER.


SEC-AUTO-05
Secret scanning.


SEC-AUTO-06
Dependency audit.


SEC-AUTO-07
Build frontend ne contient aucun secret interdit.


SEC-AUTO-08
CSP headers présents en staging.


SEC-AUTO-09
Service worker n’a aucune règle de cache Data API.


SEC-AUTO-10
Exports sans PII inattendue.


49. Tests sécurité manuels avant étude


- tenter de lire une Session d’un autre user via REST direct ;
- modifier UUID ;
- appeler RPC avec curl/Postman hors UI ;
- ouvrir admin avec user normal ;
- admin aal1 ;
- block / remove friend ;
- deep link ancien ;
- offline après logout ;
- inspecter Cache Storage / IndexedDB ;
- inspecter bundle ;
- inspecter Network payloads ;
- tester XSS strings ;
- tester invitation expirée ;
- restaurer backup ;
- inspecter export.


50. Go / No-Go sécurité


NO-GO immédiat si :
- service_role frontend ;
- table sensible exposée sans RLS/grants contrôlés ;
- vue qui contourne RLS ;
- admin accessible aal1 ;
- utilisateur A lit/modifie B ;
- social retourne des colonnes non autorisées ;
- backup en clair ;
- cache PWA conserve données privées ;
- textes libres dans analytics/logs ;
- export recherche contient e-mail sans demande explicite ;
- suppression compte laisse un accès social actif.


51. Risques résiduels acceptables au MVP


- pas de bug bounty ;
- pas de SIEM complet ;
- pas d’IDS ;
- pas de WAF avancé payant ;
- pas de chiffrement applicatif champ par champ ;
- pas de SOC dédié ;
- pas de pentest professionnel obligatoire avant premier test fermé si le budget ne le permet pas.


En contrepartie :
surface réduite, RLS testée, MFA admin, données minimisées, tests négatifs et protocole fermé.


52. Revue future


Revoir le threat model :
- après Figma si nouveaux flux ;
- avant première migration production ;
- avant ajout de fichier/avatar upload ;
- avant analytics externe ;
- avant intégration montre/Strava ;
- avant passage public massif ;
- après incident de sécurité.


53. Conclusion


La priorité de sécurité Myrte n’est pas une sophistication cryptographique excessive.


Les points vitaux sont :
1. contrôle d’accès DB correct ;
2. vues/RPC non privilégiées par accident ;
3. aucun secret frontend ;
4. MFA admin ;
5. pas de cache privé involontaire ;
6. sauvegardes chiffrées ;
7. minimisation ;
8. opérations métier atomiques ;
9. tests négatifs automatisés.