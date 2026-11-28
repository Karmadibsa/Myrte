# Procédure d’incident et notification de violation de données (RGPD art. 33–34)

Ce document complète `docs/operations/BACKUP-RESTORE.md` et définit la conduite à tenir en cas d’incident de sécurité ou de violation de données personnelles sur **Myrte**.

> Les champs `[À COMPLÉTER]` doivent être renseignés par le responsable du traitement avant l’ouverture de l’étude `J0`.

## 1. Contacts & responsabilités

- **Responsable du traitement / Maintenance :** Axel Momper (`[À COMPLÉTER : e-mail & téléphone d’astreinte]`)
- **Hébergeurs / Sous-traitants concernés :** Supabase (BDD/Auth) · Netlify (Frontends)

## 2. Triage SRE immédiat (0–2 heures)

1. **Contenir sans détruire les preuves :** révoquer les jetons/secrets exposés (rotation `NOTIFICATION_WORKER_SECRET`, clés API, sessions Auth concernées) ou isoler la route/Edge Function affectée.
2. **Protéger l’intégrité :** ne jamais ré-exécuter de purge destructive avant d’avoir identifié le périmètre.
3. **Évaluer le risque PII :** déterminer si des données personnelles (e-mail, suivi d’activité, notes privées, réponses questionnaires) ont été exposées, altérées ou perdues.

## 3. Qualification & notification CNIL sous 72 heures (RGPD art. 33)

- **Délai légal impératif :** si la violation est susceptible d’engendrer un risque pour les droits et libertés des personnes, notifier la **CNIL** (`notifications.cnil.fr`) dans les **72 heures** suivant la prise de connaissance.
- **Éléments à consigner dans le registre interne des violations :**
  - nature de la violation et catégories/nombre approximatif de personnes et d’enregistrements concernés ;
  - nom et coordonnées du point de contact (`[À COMPLÉTER]`) ;
  - conséquences probables de la violation ;
  - mesures prises ou envisagées pour remédier à la violation et en atténuer les effets.

## 4. Information des personnes concernées (RGPD art. 34)

- Si le risque pour les personnes est **élevé**, informer directement les utilisateurs/participants concernés dans les meilleurs délais en langage clair (nature de l’incident, mesures prises, recommandations : ex. changement de mot de passe ou révocation de sessions).

## 5. Clôture et post-mortem

- Documenter la cause racine, ajouter un test de non-régression (SQL `pgTAP` ou Vitest/Playwright) et mettre à jour `CHANGELOG.md` + `docs/HANDOFF.md` sans jamais exposer de secret ou de donnée personnelle dans Git.
