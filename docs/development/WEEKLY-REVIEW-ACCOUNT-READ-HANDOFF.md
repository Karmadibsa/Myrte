# MYRTE — Bilans hebdomadaires : données privées et état de lecture

**16 octobre 2026 — implémenté sur `dev`, tests non exécutés.**

Les bilans contiennent du texte libre personnel. La page entière est maintenant remontée avec une clé `user.id` lors d'un changement de compte : anciennes réponses, brouillons sélectionnés et messages de synchronisation ne persistent pas visuellement chez le compte suivant. L'état de lecture des `get_weekly_reviews` devient explicite : `reviewsVerified`, `reviewsLoading`, `reviewsError`. Un RPC échoué ne présente jamais une liste vide comme confirmée. Un bouton permet de recommencer **uniquement** la lecture.

Un nouvel envoi en ligne est suspendu tant que la liste serveur n'a pas été vérifiée ; cela évite de soumettre une révision de bilan reposant sur un état inconnu. Les brouillons locaux et la file hors ligne existante restent accessibles si le navigateur est hors ligne. Les contrôles de concurrence et les UUID de soumission côté serveur demeurent indispensables.

**Codex :** TypeScript/ESLint/Vitest/E2E, changement de compte A→B avec réponse tardive, chargement réseau échoué puis tableau vide puis réponse non vide, sélection de semaine lors de la reprise d'un brouillon, passage hors-ligne et restauration de file. Vérifier que `get_weekly_reviews` inaccessible ne devient pas un bilan vierge implicitement prêt à écraser le serveur. Aucun test exécuté, pas de modification DA ni `main`.
