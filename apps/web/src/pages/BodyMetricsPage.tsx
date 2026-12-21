import { BodyMetricsPanel } from '../body-metrics/BodyMetricsPanel';

export function BodyMetricsPage() {
  return (
    <section className="ak-page ak-settings" aria-labelledby="bm-page-title">
      <h1 id="bm-page-title" className="h1">
        Poids
      </h1>
      <BodyMetricsPanel />
    </section>
  );
}
