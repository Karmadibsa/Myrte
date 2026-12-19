import { Link } from 'react-router';
import { BodyMetricsPanel } from '../body-metrics/BodyMetricsPanel';

export function BodyMetricsPage() {
  return (
    <section aria-labelledby="bm-page-title">
      <p>
        <Link to="/profil">Retour au profil</Link>
      </p>
      <h1 id="bm-page-title">Poids</h1>
      <BodyMetricsPanel />
    </section>
  );
}
