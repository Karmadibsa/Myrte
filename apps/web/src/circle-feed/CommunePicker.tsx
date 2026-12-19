import { useEffect, useId, useState } from 'react';
import { searchCommunes, type CommuneHit } from '@myrte/database';
import { supabase } from '../lib/supabase';

export type PickedCommune = { id: string; name: string; department: string };

/** Recherche de commune par nom (référentiel INSEE), sans géolocalisation. */
export function CommunePicker({
  label,
  value,
  onChange,
}: {
  label: string;
  value: PickedCommune;
  onChange: (c: PickedCommune) => void;
}) {
  const listId = useId();
  const [text, setText] = useState(value.name);
  const [hits, setHits] = useState<CommuneHit[]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  function pick(h: CommuneHit) {
    onChange({ id: h.id, name: h.name, department: h.department });
    setText(h.name);
    setOpen(false);
  }

  useEffect(() => {
    if (!open || text.trim().length < 2) {
      setHits([]);
      return;
    }
    let live = true;
    const timer = window.setTimeout(() => {
      void searchCommunes(supabase, text).then(({ data }) => {
        if (live) {
          setHits((data ?? []) as CommuneHit[]);
          setActive(0);
        }
      });
    }, 150);
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, [text, open]);

  return (
    <label className="cf-inline-field cf-commune">
      <span>{label}</span>
      <input
        type="search"
        role="combobox"
        aria-expanded={open && hits.length > 0}
        aria-controls={listId}
        aria-autocomplete="list"
        autoComplete="off"
        value={text}
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => {
          setText(e.target.value);
          setOpen(true);
        }}
        aria-activedescendant={open && hits[active] ? `${listId}-${hits[active].id}` : undefined}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            setOpen(false);
            setText(value.name);
          } else if (open && hits.length > 0) {
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setActive((a) => (a + 1) % hits.length);
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              setActive((a) => (a - 1 + hits.length) % hits.length);
            } else if (e.key === 'Enter') {
              e.preventDefault();
              const h = hits[active];
              if (h) pick(h);
            }
          }
        }}
        onBlur={() => {
          setOpen(false);
          // Le texte affiché doit toujours correspondre à la commune réellement choisie.
          setText(value.name);
        }}
      />
      {open && hits.length > 0 ? (
        <ul id={listId} role="listbox" className="cf-commune-list">
          {hits.map((h, i) => (
            <li
              key={h.id}
              id={`${listId}-${h.id}`}
              role="option"
              aria-selected={i === active}
              onMouseDown={(e) => {
                e.preventDefault();
                pick(h);
              }}
            >
              {h.name} <span className="cf-muted">({h.department})</span>
            </li>
          ))}
        </ul>
      ) : null}
    </label>
  );
}
