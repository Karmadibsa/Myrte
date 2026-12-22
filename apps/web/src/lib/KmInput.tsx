import { useEffect, useRef, useState, type InputHTMLAttributes } from 'react';
import { kmToMeters, metersToKm } from './distance';

const ERROR = 'Indiquez une distance en kilomètres, par exemple 7,5.';

/**
 * Distance saisie en kilomètres. `value` et `onChange` parlent en mètres (texte), comme les
 * brouillons et la base. Une saisie illisible bloque l'envoi du formulaire et n'est pas gardée.
 */
export function KmInput({
  value,
  onChange,
  ...input
}: {
  value: string;
  onChange: (meters: string) => void;
} & Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type'>) {
  const ref = useRef<HTMLInputElement>(null);
  const shown = (meters: string) => metersToKm(Number(meters) || null);
  const [text, setText] = useState(() => shown(value));
  const lastSent = useRef(value);

  // Brouillon restauré ou effacé depuis l'extérieur : l'écran suit, sans gêner la frappe.
  useEffect(() => {
    if (value === lastSent.current) return;
    lastSent.current = value;
    setText(shown(value));
    ref.current?.setCustomValidity('');
  }, [value]);

  return (
    <input
      {...input}
      ref={ref}
      type="text"
      inputMode="decimal"
      autoComplete="off"
      maxLength={9}
      value={text}
      onChange={(event) => {
        const next = event.target.value;
        const meters = kmToMeters(next);
        setText(next);
        event.target.setCustomValidity(meters === undefined ? ERROR : '');
        const sent = meters ? String(meters) : '';
        lastSent.current = sent;
        onChange(sent);
      }}
    />
  );
}
