import { BodyMetricsPanel } from '../body-metrics/BodyMetricsPanel';

export function BodyMetricsPage() {
  return (
    <section aria-labelledby="bm-page-title">
      <h1 id="bm-page-title">Poids</h1>
      <BodyMetricsPanel />
    </section>
  );
}
