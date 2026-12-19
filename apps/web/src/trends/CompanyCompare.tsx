import { Link } from 'react-router';
import type { CompanyComparison } from './company-compare';

/** Seul, à deux, en groupe : un constat sur ses propres séances, sans verdict. */
export function CompanyCompare({ comparison }: { comparison: CompanyComparison }) {
  const max = Math.max(1, ...comparison.stats.map((s) => s.count));
  return (
    <section className="cc-card" aria-labelledby="cc-title">
      <h2 id="cc-title">Seul, à deux ou en groupe</h2>
      {comparison.labelled === 0 ? (
        <p className="muted prose">
          Précisez avec qui vous avez fait vos séances, dans l’{' '}
          <Link to="/suivi/historique">historique</Link>, pour voir ici comment elles se
          répartissent.
        </p>
      ) : (
        <>
          <ul className="raw-list cc-list">
            {comparison.stats.map((stat) => (
              <li key={stat.key}>
                <span className="cc-name">{stat.label}</span>
                <span className="cc-track" aria-hidden="true">
                  <i style={{ width: `${(stat.count / max) * 100}%` }} />
                </span>
                <span className="cc-value">
                  {stat.count} séance{stat.count > 1 ? 's' : ''}
                  {stat.feeling !== null ? ` · ressenti moyen ${stat.feeling}` : ''}
                </span>
              </li>
            ))}
          </ul>
          <p className="muted">
            Un constat sur vos 28 derniers jours, sans meilleur choix.
            {comparison.unlabelled > 0
              ? ` ${comparison.unlabelled} séance${comparison.unlabelled > 1 ? 's' : ''} sans précision.`
              : ''}
          </p>
        </>
      )}
    </section>
  );
}
