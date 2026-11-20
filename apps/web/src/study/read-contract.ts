/** Study RPCs return sets of rows. A malformed RPC envelope is not proof
 * that the user is not participating or has no scheduled research actions. */
export type StudyParticipantContext = {
  participant_code: string;
  study_version: string;
  app_version_at_entry: string;
  enrolled_at: string;
  consent_verified_at: string | null;
  research_data_allowed: boolean;
  withdrawn_at: string | null;
  study_completed_at: string | null;
};

export type StudyActionRow = {
  action_id: string;
  action_type: string;
  due_at: string | null;
  status: 'upcoming' | 'available' | 'completed' | 'skipped';
  external_url: string | null;
  completed_at: string | null;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
function optionalText(value: unknown): value is string | null {
  return value === null || typeof value === 'string';
}

function isParticipant(value: unknown): value is StudyParticipantContext {
  return (
    isRecord(value) &&
    typeof value.participant_code === 'string' &&
    typeof value.study_version === 'string' &&
    typeof value.app_version_at_entry === 'string' &&
    typeof value.enrolled_at === 'string' &&
    optionalText(value.consent_verified_at) &&
    typeof value.research_data_allowed === 'boolean' &&
    optionalText(value.withdrawn_at) &&
    optionalText(value.study_completed_at)
  );
}

function isAction(value: unknown): value is StudyActionRow {
  return (
    isRecord(value) &&
    typeof value.action_id === 'string' &&
    typeof value.action_type === 'string' &&
    optionalText(value.due_at) &&
    ['upcoming', 'available', 'completed', 'skipped'].includes(String(value.status)) &&
    optionalText(value.external_url) &&
    optionalText(value.completed_at)
  );
}

export function requireStudyRead(
  contextData: unknown,
  actionData: unknown,
): { context: StudyParticipantContext | null; actions: StudyActionRow[] } {
  if (
    !Array.isArray(contextData) ||
    contextData.length > 1 ||
    !contextData.every(isParticipant) ||
    !Array.isArray(actionData) ||
    !actionData.every(isAction) ||
    (contextData.length === 0 && actionData.length > 0)
  ) {
    throw new Error('study_read_unconfirmed');
  }
  return { context: contextData[0] ?? null, actions: actionData };
}

export function confirmedStudyWithdrawal(data: unknown): string | null {
  if (!Array.isArray(data) || data.length !== 1 || !isRecord(data[0])) {
    return null;
  }
  return typeof data[0].withdrawn_at === 'string' && data[0].withdrawn_at.length > 0
    ? data[0].withdrawn_at
    : null;
}
