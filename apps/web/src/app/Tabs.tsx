import { useRef, type KeyboardEvent } from 'react';

export type TabItem<T extends string> = { id: T; label: string };

/** Volets d'une page : une vue à la fois pour ne pas défiler. Flèches gauche et droite au clavier. */
export function Tabs<T extends string>({
  name,
  label,
  items,
  value,
  onChange,
}: {
  /** Préfixe des identifiants, partagé avec `tabPanel`. */
  name: string;
  label: string;
  items: readonly TabItem<T>[];
  value: T;
  onChange: (id: T) => void;
}) {
  const nodes = useRef<Partial<Record<T, HTMLButtonElement | null>>>({});

  function onKey(event: KeyboardEvent, index: number) {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = items[(index + step + items.length) % items.length]!.id;
    onChange(next);
    nodes.current[next]?.focus();
  }

  return (
    <div className="ak-tabs" role="tablist" aria-label={label}>
      {items.map((item, index) => (
        <button
          key={item.id}
          ref={(node) => {
            nodes.current[item.id] = node;
          }}
          type="button"
          role="tab"
          id={`${name}-tab-${item.id}`}
          aria-selected={value === item.id}
          aria-controls={`${name}-panel-${item.id}`}
          tabIndex={value === item.id ? 0 : -1}
          onClick={() => onChange(item.id)}
          onKeyDown={(event) => onKey(event, index)}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

/** Attributs du volet : il reste dans la page, masqué, pour garder les saisies en cours. */
export function tabPanel<T extends string>(name: string, id: T, value: T) {
  return {
    id: `${name}-panel-${id}`,
    role: 'tabpanel',
    'aria-labelledby': `${name}-tab-${id}`,
    className: 'ak-panel',
    hidden: value !== id,
  };
}
