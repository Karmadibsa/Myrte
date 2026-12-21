/**
 * Entrée de la démo : la vraie application, inchangée, sur une page cloisonnée.
 * L'import dynamique garantit que rien de l'application ne s'exécute avant la cloison.
 */
import './isolate';

void (async () => {
  await import('../main');
  const { followRoutes } = await import('./follow');
  followRoutes();
})();
