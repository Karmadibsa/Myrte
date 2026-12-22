import { useState } from 'react';
import { isSwimming } from './distance';
import { KmInput } from './KmInput';
import './distance-field.css';

const POOLS = [25, 50] as const;

/**
 * Distance d'une séance, à poser dans un `.ak-pair`. En natation, elle se saisit en mètres, ou en
 * longueurs une fois le bassin choisi. La valeur gardée est toujours en mètres.
 */
export function DistanceField({
  id,
  label,
  activityLabel,
  value,
  onChange,
  disabled,
  name,
}: {
  id: string;
  label: string;
  activityLabel: string | null | undefined;
  value: string;
  onChange: (meters: string) => void;
  disabled?: boolean;
  name?: string;
}) {
  const unit = isSwimming(activityLabel) ? 'm' : 'km';
  return (
    <>
      <label htmlFor={id}>
        {label} ({unit})
        <KmInput
          key={unit}
          id={id}
          {...(name ? { name } : {})}
          unit={unit}
          value={value}
          disabled={disabled}
          onChange={onChange}
        />
      </label>
      {unit === 'm' ? (
        <PoolLengths id={id} meters={value} disabled={disabled} onChange={onChange} />
      ) : null}
    </>
  );
}

function PoolLengths({
  id,
  meters,
  disabled,
  onChange,
}: {
  id: string;
  meters: string;
  disabled: boolean | undefined;
  onChange: (meters: string) => void;
}) {
  const [count, setCount] = useState('');
  const [pool, setPool] = useState<number | null>(null);
  const total = (lengths: string, size: number | null) =>
    size && /^\d{1,4}$/.test(lengths) && Number(lengths) > 0 ? String(Number(lengths) * size) : '';
  const change = (lengths: string, size: number | null) => {
    setCount(lengths);
    setPool(size);
    const next = total(lengths, size);
    if (next) onChange(next);
  };
  const result = total(count, pool);

  return (
    <details className="more-details ak-wide ak-lengths">
      <summary>Compter en longueurs</summary>
      <div className="ak-pair">
        <label htmlFor={`${id}-lengths`}>
          Nombre de longueurs
          <input
            id={`${id}-lengths`}
            inputMode="numeric"
            autoComplete="off"
            maxLength={4}
            value={count}
            disabled={disabled}
            onChange={(event) => change(event.target.value.replace(/\D/g, ''), pool)}
          />
        </label>
        <div role="group" aria-labelledby={`${id}-pool`}>
          <span id={`${id}-pool`}>Bassin</span>
          <div className="ak-pills">
            {POOLS.map((size) => (
              <button
                key={size}
                type="button"
                className="ak-pill"
                aria-pressed={pool === size}
                disabled={disabled}
                onClick={() => change(count, size)}
              >
                {size} m
              </button>
            ))}
          </div>
        </div>
      </div>
      <p className="ak-fine" aria-live="polite">
        {result && result === meters
          ? `Soit ${Number(result).toLocaleString('fr-FR')} m, reportés dans la distance.`
          : ''}
      </p>
    </details>
  );
}
