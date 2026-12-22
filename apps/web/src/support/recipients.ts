export type SupportRecipient = { id: string; name: string };

/** Amis proches qui acceptent les demandes d'encouragement. Une réponse illisible est une erreur. */
export function requireSupportRecipients(data: unknown): SupportRecipient[] {
  if (!Array.isArray(data)) throw new Error('relationships_unconfirmed');
  return data.flatMap((value: unknown) => {
    const row = value as Record<string, unknown> | null;
    if (
      typeof row !== 'object' ||
      row === null ||
      typeof row.other_user_id !== 'string' ||
      typeof row.display_name !== 'string'
    )
      throw new Error('relationships_unconfirmed');
    return row.relationship_status === 'accepted' && row.can_request_support === true
      ? [{ id: row.other_user_id, name: row.display_name }]
      : [];
  });
}

/** « Prisca », « Prisca et Marie », « Prisca, Marie et William ». */
export function listNames(names: readonly string[]): string {
  return new Intl.ListFormat('fr-FR', { type: 'conjunction' }).format(names);
}
