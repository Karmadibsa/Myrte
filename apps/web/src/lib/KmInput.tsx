import { useEffect, useRef, useState, type InputHTMLAttributes } from 'react';
import { kmToMeters, metersToKm, readMeters } from './distance';

const UNITS = {
  km: { read: kmToMeters, error: 'Indiquez une distance en kilomètres, par exemple 7,5.' },
  m: { read: readMeters, error: 'Indiquez une distance en mètres, par exemple 1000.' },
};

/**
 * Distance saisie en kilomètres, ou en mètres pour la natation. `value` et `onChange` parlent en mètres (texte), comme les
 * brouillons et la base. Une saisie illisible bloque l'envoi du formulaire et n'est pas gardée.
 */
export function KmInput({
  value,
  onChange,
  unit = 'km',
  ...input
}: {
  value: string;
  onChange: (meters: string) => void;
  unit?: 'km' | 'm';
} & Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'>) {
  const ref = useRef<HTMLInputElement>(null);
  const shown = (meters: string) => (unit === 'm' ? meters : metersToKm(Number(meters) || null));
  const [text, setText] = useState(() => shown(value));
  const lastSent = useRef(value);

  // Brouillon restauré ou effacé depuis l'extérieur : l'écran suit, sans gêner la frappe.
  useEffect(() => {
    if (value === lastSent.current) return;
    lastSent.current = value;
    setText(shown(value));
    ref.current?.setCustomValidity('');
    // L'unité ne change pas pendant la vie du champ : DistanceField le recrée.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <input
      {...input}
      ref={ref}
      data-distance
      type="text"
      inputMode={unit === 'm' ? 'numeric' : 'decimal'}
      autoComplete="off"
      maxLength={9}
      value={text}
      onChange={(event) => {
        const next = event.target.value;
        const meters = UNITS[unit].read(next);
        setText(next);
        event.target.setCustomValidity(meters === undefined ? UNITS[unit].error : '');
        const sent = meters ? String(meters) : '';
        lastSent.current = sent;
        onChange(sent);
      }}
    />
  );
}
