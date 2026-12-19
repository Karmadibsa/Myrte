export type PillOption<T extends string> = { value: T; label: string; count: number };

type Props<T extends string> = {
  legend: string;
  options: PillOption<T>[];
  /** Valeurs actives ; vide = aucun filtre. */
  selected: ReadonlySet<T>;
  onToggle: (value: T) => void;
  onClear: () => void;
};

/**
 * Filtres en pastilles : chaque pastille affiche son effectif, un appui l'active ou la retire
 * (manipulation directe), « Tout effacer » apparaît dès qu'un filtre est actif.
 */
export function FilterPills<T extends string>({
  legend,
  options,
  selected,
  onToggle,
  onClear,
}: Props<T>) {
  return (
    <div className="admin-filter-row" role="group" aria-label={legend}>
      {options.map((option) => {
        const active = selected.has(option.value);
        return (
          <button
            key={option.value}
            type="button"
            className={active ? 'btn admin-pill active' : 'btn line admin-pill'}
            aria-pressed={active}
            onClick={() => onToggle(option.value)}
          >
            {option.label} <span className="pill-count">{option.count}</span>
            {active ? <span className="sr-only"> (retirer ce filtre)</span> : null}
          </button>
        );
      })}
      {selected.size > 0 ? (
        <button type="button" className="btn line admin-pill" onClick={onClear}>
          Tout effacer
        </button>
      ) : null}
    </div>
  );
}
