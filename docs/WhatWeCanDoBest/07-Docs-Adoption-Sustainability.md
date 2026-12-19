# 07 · Documentation, adoption, open source, IA, visibilité, internationalisation

## Documentation et transmissibilité

**Forces** : `CLAUDE.md`, `AGENTS.md`, `docs/HANDOFF.md` (168 lignes), CDC V2, protocole, `LOCAL-GATE.md`, runbooks (`BACKUP-RESTORE`, `DEPLOIEMENT`, `INCIDENT-RGPD-72H`, `NOTIFICATION-WORKER`), matrice routes-rôles.

**Faiblesses** :

- `docs/development/` contient 84 fichiers dont **73 `*-HANDOFF.md`** issus de petits lots successifs. Chacun est utile à sa date, l'ensemble est un bruit : impossible de savoir lequel est encore vrai.
- Plusieurs documents se contredisent dans le temps (AIPD cite 99 migrations, le dépôt en a 102 ; mémoire cite des chiffres figés au 20/11).
- Pas d'ADR (décisions d'architecture) formels : les décisions sont dans les PR et le HANDOFF.

**Recommandation (WWCDB-015, P2)** : un `docs/INDEX.md` (« par où commencer » en 10 lignes), regrouper les 73 passations par thème (hors-ligne, confidentialité, admin, session) dans 5 notes de synthèse, déplacer les originaux dans `docs/archive/` sans les supprimer, et adopter un format d'ADR court (contexte, décision, conséquences) pour les décisions d'Axel du fichier `14-Continuous-Improvement.md` de ce dossier. À faire sans modifier le sens de ce qui est archivé.

**Essai de reprise** : demander à une personne extérieure d'installer, lancer, modifier un écran et restaurer. Non fait (WWCDB-024).

## Adoption et satisfaction

- Première valeur : cible #17 (moins de 2 minutes). Non mesurée.
- Retours : module « Bug ou idée ? » et UMUX-Lite (Lewis, Utesch et Maher, 2013, mesure de facilité d'usage en 2 questions) dans le formulaire de fin de test : bon choix, court. À compléter par 3 tâches observées en 20 minutes avec 5 testeurs (méthode classique d'usabilité avec un petit nombre, Nielsen) plutôt que par plus de questionnaires.
- Respect de l'utilisateur : rien ne cherche à maximiser le temps passé ; les 3 notifications sont sobres. À conserver.
- Risque d'adoption : un testeur qui ne comprend pas qu'une fonction est « simulée » perd confiance. Message « simulé, c'est normal » décidé ; marquage visible maquette/réel à renforcer (WWCDB-013).

## Open source et pérennité

- Licence : voir [05-Security-Privacy.md](05-Security-Privacy.md) (WWCDB-022).
- Fonctions qui s'arrêteraient si un fournisseur changeait : e-mails (Resend), Auth et RLS (Supabase), formulaires de secours (Netlify), notifications push (service du navigateur). Rien de bloquant pour un pilote de 4 mois ; à écrire dans le plan de fin #72.
- Auto-hébergement : Supabase local fonctionne (c'est déjà la base des tests), donc un repli existe.

## Intelligence artificielle et automatisation

**Recommandation : ne pas intégrer d'IA dans l'appli pendant l'étude.** Raisons : données de santé et de ressenti (confidentialité), validité de l'étude (une suggestion algorithmique est une variable de plus sur H1), sous-traitant supplémentaire à documenter, aucun besoin identifié que la règle métier ne couvre déjà (plan de secours, contrefactuel d'annulation évitée). Les pistes à ré-évaluer après le mémoire : résumé hebdomadaire local, classement de retours « Bug ou idée ? » côté admin (données non sensibles). Statut : P4, exploration.

L'automatisation utile existe déjà côté développement (CI, scripts) ; l'améliorer, c'est WWCDB-004 et WWCDB-005.

## SEO, GEO et visibilité

L'appli est volontairement `noindex` (en-tête `X-Robots-Tag`, `robots.txt` corrigé le 18/12) : c'est cohérent. Seule la **vitrine** a un besoin de découvrabilité, et uniquement pour recruter. Vérifications à faire quand elle sera en ligne : titre et description, Open Graph pour les partages (WhatsApp, Instagram), `sitemap.xml`, rendu HTML sans JavaScript du texte principal, lien vers la notice d'information. Pas de technique d'optimisation pour les assistants IA (GEO) : preuves insuffisantes ; un contenu clair et des métadonnées correctes suffisent (WWCDB-025, P3).

## Internationalisation et compatibilité

Public local français, adultes, mobile : l'application en français seul est **un choix justifié**, pas une lacune. Points implicites à vérifier : fuseau horaire pour « lundi 00h » et rappels, format de dates et décimales (virgule), unités (kg, cm, km), anciens téléphones (Safari iOS, Android récents). Non évalué : aucun test sur appareil réel, voir gate P0.
