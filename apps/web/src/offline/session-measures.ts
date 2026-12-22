import type { SessionMeasures } from '@myrte/database';
import {
  isDoneResult,
  recordSessionResultSchema,
  type RecordSessionResultInput,
} from '@myrte/domain';
import type { OfflineMutation } from './drafts';

/**
 * Ressenti, durée et distance ajoutés à un résultat encore en attente sur l'appareil.
 *
 * Renvoie la requête complétée, avec le même identifiant : la séance ne part toujours qu'une
 * fois. Renvoie null dès que la requête a pu être envoyée, ou si elle n'est pas celle attendue :
 * une requête peut-être déjà reçue par le serveur ne doit jamais changer de contenu.
 */
export function withAddedMeasures(
  row: OfflineMutation | undefined,
  userId: string,
  sessionId: string,
  measures: SessionMeasures,
): RecordSessionResultInput | null {
  if (
    !row ||
    row.userId !== userId ||
    row.kind !== 'record_session_result' ||
    row.status !== 'pending' ||
    row.attemptCount !== 0 ||
    row.dispatchAttempted !== false ||
    row.uncertainServerOutcome !== false ||
    row.claimToken ||
    row.lastError
  )
    return null;
  const current = recordSessionResultSchema.safeParse(row.payload);
  if (
    !current.success ||
    current.data.sessionId !== sessionId ||
    !isDoneResult(current.data.resultStatus)
  )
    return null;
  // Comme sur le serveur : seuls les champs vides se complètent, rien n'est remplacé.
  const next = recordSessionResultSchema.safeParse({
    ...current.data,
    feelingScore: current.data.feelingScore ?? measures.feelingScore,
    actualDurationMinutes: current.data.actualDurationMinutes ?? measures.actualDurationMinutes,
    actualDistanceMeters: current.data.actualDistanceMeters ?? measures.actualDistanceMeters,
  });
  return next.success ? next.data : null;
}
