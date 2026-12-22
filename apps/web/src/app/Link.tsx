import { Link as RouterLink, type LinkProps } from 'react-router';

/**
 * Lien interne de l'app : chaque changement d'écran garde la même continuité que les onglets
 * (docs/da/motion.md). À utiliser à la place du `Link` de react-router.
 */
export function Link(props: LinkProps) {
  return <RouterLink viewTransition {...props} />;
}
