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

  useEffect(() => {
    if (!open || text.trim().length < 2) {
      setHits([]);
      return;
    }
    let live = true;
    const timer = window.setTimeout(() => {
      void searchCommunes(supabase, text).then(({ data }) => {
        if (live) setHits((data ?? []) as CommuneHit[]);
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
        onBlur={() => window.setTimeout(() => setOpen(false), 150)}
      />
      {open && hits.length > 0 ? (
        <ul id={listId} role="listbox" className="cf-commune-list">
          {hits.map((h) => (
            <li
              key={h.id}
              role="option"
              aria-selected={h.id === value.id}
              onMouseDown={(e) => {
                e.preventDefault();
                onChange({ id: h.id, name: h.name, department: h.department });
                setText(h.name);
                setOpen(false);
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
