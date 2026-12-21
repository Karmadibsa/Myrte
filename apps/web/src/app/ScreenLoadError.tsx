import { useEffect } from 'react';
import { useRouteError } from 'react-router';

/**
 * Affiché à la place d'un écran qui n'a pas pu se charger (réseau coupé, nouvelle version en ligne)
 * ou qui a planté. Le menu reste utilisable autour.
 */
export function ScreenLoadError() {
  const error = useRouteError();

  useEffect(() => {
    // Seul le nom de l'erreur est journalisé : jamais de texte saisi ni de donnée privée.
    console.error('MYRTE_UI_ERROR', { name: error instanceof Error ? error.name : 'RouteError' });
  }, [error]);

  return (
    <section aria-labelledby="screen-error-title" role="alert">
      <h1 id="screen-error-title">Cet écran n’a pas pu s’afficher</h1>
      <p>
        La connexion est peut-être coupée, ou une nouvelle version vient d’arriver. Vos brouillons
        gardés sur cet appareil ne sont pas supprimés.
      </p>
      <button type="button" onClick={() => window.location.reload()}>
        Recharger
      </button>
    </section>
  );
}
