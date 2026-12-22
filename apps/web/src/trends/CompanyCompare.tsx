import { Link } from '../app/Link';
import type { CompanyComparison, CompanyStat } from './company-compare';

function describe(stat: CompanyStat): string {
  const count = `${stat.count} séance${stat.count > 1 ? 's' : ''}`;
  const facts = [
    stat.due > 0
      ? `${stat.kept} tenue${stat.kept > 1 ? 's' : ''} sur ${stat.due} prévue${stat.due > 1 ? 's' : ''}`
      : count,
    stat.feeling !== null ? `ressenti moyen ${stat.feeling.toLocaleString('fr-FR')}` : null,
  ];
  return facts.filter(Boolean).join(' · ');
}

/** Seul, à deux, en groupe : un constat sur ses propres séances, sans verdict. */
export function CompanyCompare({ comparison }: { comparison: CompanyComparison }) {
  return (
    <section className="cc-card" aria-labelledby="cc-title">
      <h2 id="cc-title">Seul, à deux ou en groupe</h2>
      {comparison.labelled === 0 ? (
        <p className="muted prose">
          Précisez avec qui vous avez fait vos séances, dans l’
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
                  <i style={{ width: `${stat.due ? (stat.kept / stat.due) * 100 : 0}%` }} />
                </span>
                <span className="cc-value">{describe(stat)}</span>
              </li>
            ))}
          </ul>
          <p className="muted">
            La barre montre la part des séances prévues que vous avez tenues, sur quatre semaines.
            Un constat, sans meilleur choix.
            {comparison.unlabelled > 0
              ? ` ${comparison.unlabelled} séance${comparison.unlabelled > 1 ? 's' : ''} sans précision.`
              : ''}
          </p>
        </>
      )}
    </section>
  );
}
