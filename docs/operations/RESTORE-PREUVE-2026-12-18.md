# Preuve de sauvegarde et restauration synthétique (issue #18, AUD-12)

- **Date :** 18 décembre 2026
- **Code :** `30ba88a` (branche `dev`, migrations `0001` à `0102`)
- **Environnement :** Supabase local (CLI 2.119.0, PostgreSQL 17 dans Docker), base **synthétique** issue de `supabase/seed.sql`. Aucune donnée réelle, aucune base distante.
- **Verdict :** `RESTORE_SMOKE_PASS`, plus 6 contrôles d'accès réussis. Les critères de l'issue ne sont pas tous couverts : voir « Reste à faire ».

## Commandes exécutées (expurgées)

1. `supabase start`, `supabase test db` : 102 fichiers, 850 tests, **PASS**.
2. Fixture : un bilan hebdomadaire synthétique créé par `submit_weekly_review` (le seed en contient zéro) sous le rôle `authenticated` du profil de test 2.
3. Sauvegarde : `pg_dump -Fc -n public -n private -n auth` (dans le conteneur PostgreSQL 17, archive de 0,9 Mo gardée hors dépôt, en `/tmp` privé).
4. Restauration : nouvelle base `myrte_restore_smoke_01` (schéma `extensions` et extensions `pgcrypto`, `uuid-ossp` créés avant), `pg_restore --no-owner --clean --if-exists` avec le rôle administrateur local. Code de sortie 0.
5. `node --test scripts/test-local-restore-guard.mjs` : 3 réussis, 0 échec.
6. `MYRTE_RESTORE_VERIFY_URL=… node scripts/verify-local-restore.mjs` :

```json
{
  "verdict": "RESTORE_SMOKE_PASS",
  "auth_fixture_count": 8,
  "profile_fixture_count": 8,
  "session_count": 9,
  "weekly_review_count": 1,
  "foreign_key_count": 67,
  "rls_and_core_rpc_present": true
}
```

7. Contrôles d'accès sur la base **restaurée** (rôles `authenticated` et `anon`, claims simulés) :
   - le propriétaire voit ses 4 séances et son bilan ;
   - un autre utilisateur voit 0 bilan du premier et moins de séances que le total (9) ;
   - `anon` reçoit `permission denied` sur `sessions`.

## Ce que la procédure a appris

- Une sauvegarde de **toute** la base échoue à la restauration : les schémas internes de la plateforme (`realtime`, `vault`, `supabase_functions`) demandent des droits que la base cible n'a pas. Il faut sauvegarder uniquement `public`, `private` et `auth`.
- La base cible doit avoir le schéma `extensions` avec `pgcrypto` et `uuid-ossp` avant `pg_restore`.
- Des avertissements `ALTER DEFAULT PRIVILEGES` et `schema "public" already exists` sont normaux et sans effet sur les données.
- En production Supabase, la restauration se fait vers un **nouveau projet**, jamais sur le projet actif.

## Reste à faire (ne pas cocher l'issue avant)

- [ ] Rejouer pgTAP **sur la base restaurée** : tenté avec `supabase test db --db-url …/myrte_restore_smoke_01`, mais les fonctions pgTAP ne sont pas trouvées sur cette base (extension `pgtap` et `search_path` à régler dans la base restaurée). Non réussi, donc non compté.
- [ ] Plan de retour arrière en production : à écrire et à répéter une fois sur un projet Supabase jetable.
- [ ] Limites de l'offre d'hébergement : vérifier dans le tableau de bord Supabase ce que le plan retenu offre réellement (sauvegardes quotidiennes, restauration à un instant donné, durée de conservation). Rien n'est supposé ici.
- [ ] Décider d'un objectif de perte de données (RPO) et de durée de reprise (RTO) pour l'étude.
