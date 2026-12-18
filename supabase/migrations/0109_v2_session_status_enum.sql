-- Lot B (CDC V2 §4.3) : deux nouveaux états finaux de séance planifiée.
-- `completed_plus` = « Fait + », `rest_decision` = « Repos choisi ».
-- Ces valeurs sont ajoutées seules dans cette migration : PostgreSQL interdit
-- d'utiliser une valeur d'enum dans la transaction qui l'a créée. Leur usage
-- (contraintes, RPC) est dans 0110.
alter type public.session_result_status add value if not exists 'completed_plus';
alter type public.session_result_status add value if not exists 'rest_decision';
