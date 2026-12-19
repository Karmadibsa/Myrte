import type { SessionCompany } from '@myrte/database';

export const companyOptions: readonly { id: SessionCompany; label: string }[] = [
  { id: 'solo', label: 'Seul' },
  { id: 'duo', label: 'À deux' },
  { id: 'group', label: 'En groupe' },
];

/** « Avec qui ? » : trois pastilles, aucune présélectionnée. Facultatif, jamais déduit. */
export function CompanyPills({
  label,
  value,
  onChoose,
  disabled = false,
}: {
  label: string;
  value: SessionCompany | null;
  onChoose: (company: SessionCompany) => void;
  /** Pendant un enregistrement : un seul choix à la fois, pour que l'écran dise ce qui est stocké. */
  disabled?: boolean;
}) {
  return (
    <div className="company-pills" role="group" aria-label={label}>
      <span aria-hidden="true">Avec qui ?</span>
      {companyOptions.map((option) => (
        <button
          key={option.id}
          type="button"
          className="company-pill"
          aria-pressed={value === option.id}
          disabled={disabled}
          onClick={() => onChoose(option.id)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
