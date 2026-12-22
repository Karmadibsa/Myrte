import { z } from 'zod';

const count = z.number().int().min(0);
const day = z.iso.date();
const measures = { sessions: count, minutes: count, meters: count };

const bilanKpisSchema = z.object({
  since: day,
  /** Huit semaines, de la plus ancienne à celle en cours. */
  weeks: z
    .array(
      z.object({
        week_start: day,
        /** Séances prévues dans la semaine entière, repos choisis exclus. */
        target: count,
        /** La part déjà arrivée à échéance : le dénominateur de la régularité. */
        contract: count,
        done: count,
        paused: z.boolean(),
      }),
    )
    .length(8),
  adapted: z.object({ ...measures, kept: count }),
  volumes: z.array(z.object({ activity_label: z.string().min(1), ...measures })),
  company: z.array(
    z.object({ company: z.enum(['solo', 'duo', 'group']), due: count, done: count }),
  ),
  encouragements: z.object({ sent: count, received: count }),
});
export type BilanKpis = z.infer<typeof bilanKpisSchema>;
export type Volume = {
  sessions: number;
  minutes: number;
  meters: number;
  /** Dénivelé montant et descendant, seulement s'il a été noté. */
  gain?: number;
  loss?: number;
};

const elevationSchema = z.array(
  z.object({
    activity_label: z.string().min(1),
    gain_meters: count,
    loss_meters: count,
    adapted_gain_meters: count,
  }),
);
export type Elevation = z.infer<typeof elevationSchema>;
export const requireElevation = (value: unknown): Elevation => elevationSchema.parse(value);

/** Dénivelé d'un sport, ou de tous si `label` est `null` (migration 0152). */
export function elevationOf(rows: Elevation, label: string | null) {
  return rows
    .filter((row) => label === null || row.activity_label === label)
    .reduce(
      (sum, row) => ({
        gain: sum.gain + row.gain_meters,
        loss: sum.loss + row.loss_meters,
        adapted: sum.adapted + row.adapted_gain_meters,
      }),
      { gain: 0, loss: 0, adapted: 0 },
    );
}

/** Une réponse illisible est une erreur, jamais un zéro. */
export function requireBilanKpis(value: unknown): BilanKpis {
  const parsed = bilanKpisSchema.safeParse(value);
  if (!parsed.success) throw new Error('bilan_kpis_projection_unconfirmed');
  return parsed.data;
}

export type Regularity = {
  done: number;
  contract: number;
  /** `null` tant qu'aucune séance n'est arrivée à échéance. */
  percent: number | null;
  previousPercent: number | null;
  pausedWeeks: number;
};

const rate = (weeks: BilanKpis['weeks']) => {
  const counted = weeks.filter((week) => !week.paused);
  const done = counted.reduce((sum, week) => sum + week.done, 0);
  const contract = counted.reduce((sum, week) => sum + week.contract, 0);
  return { done, contract, percent: contract ? Math.round((done / contract) * 100) : null };
};

/** Régularité (CDC V2 §7.1) : séances tenues sur séances prévues, semaines en pause exclues. */
export function regularityOf(kpis: BilanKpis): Regularity {
  const current = kpis.weeks.slice(4);
  return {
    ...rate(current),
    previousPercent: rate(kpis.weeks.slice(0, 4)).percent,
    pausedWeeks: current.filter((week) => week.paused).length,
  };
}

/** Volume d'un sport, ou de tous si `label` est `null`. */
export function volumeOf(kpis: BilanKpis, label: string | null): Volume {
  return kpis.volumes
    .filter((row) => label === null || row.activity_label === label)
    .reduce<Volume>(
      (sum, row) => ({
        sessions: sum.sessions + row.sessions,
        minutes: sum.minutes + row.minutes,
        meters: sum.meters + row.meters,
      }),
      { sessions: 0, minutes: 0, meters: 0 },
    );
}

/** 130 devient « 2 h 10 ». */
export function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;
  return `${Math.floor(minutes / 60)} h${rest ? ` ${String(rest).padStart(2, '0')}` : ''}`;
}

/** 18250 devient « 18,3 km ». */
export function formatMeters(meters: number): string {
  return `${new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(meters / 1000)} km`;
}

/** Durée et distance connues, sans afficher un zéro qui voudrait dire « non renseigné ». */
export function formatMeasures({ minutes, meters, gain, loss }: Volume): string | null {
  const climb = (value: number) => value.toLocaleString('fr-FR');
  const parts = [
    minutes ? formatMinutes(minutes) : null,
    meters ? formatMeters(meters) : null,
    gain ? `${climb(gain)} m D+` : null,
    loss ? `${climb(loss)} m D−` : null,
  ];
  return parts.filter(Boolean).join(' · ') || null;
}
