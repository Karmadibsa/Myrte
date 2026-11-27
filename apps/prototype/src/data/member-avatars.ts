export type AvatarTone = 'violet' | 'sage' | 'amber' | 'slate';

export const MEMBER_AVATARS: Partial<Record<string, string>> = {
  axel: '/avatars/axel.webp',
  prisca: '/avatars/prisca.webp',
  stephane: '/avatars/stephane.webp',
  marie: '/avatars/marie.webp',
  florian: '/avatars/florian.webp',
  matis: '/avatars/matis.webp',
  thomas: '/avatars/thomas.webp',
  vincent: '/avatars/vincent.webp',
  william: '/avatars/william.webp',
};

const AVATAR_TONES: readonly AvatarTone[] = ['violet', 'sage', 'amber', 'slate'];

function normalizeLookupKey(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

export function resolveMemberAvatarUrl(memberId?: string, name?: string): string | undefined {
  if (memberId) {
    const byId = MEMBER_AVATARS[normalizeLookupKey(memberId)];
    if (byId) return byId;
  }
  if (name) {
    const firstToken = name.split(/[\s(]+/)[0];
    if (firstToken) {
      const byName = MEMBER_AVATARS[normalizeLookupKey(firstToken)];
      if (byName) return byName;
    }
  }
  return undefined;
}

export function getMemberInitials(name: string): string {
  const tokens = name.replaceAll('.', '').trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return 'MY';
  if (tokens.length === 1) return tokens[0]!.slice(0, 2).toUpperCase();
  return `${tokens[0]![0] ?? ''}${tokens[1]![0] ?? ''}`.toUpperCase();
}

export function getMemberAvatarTone(seed: string): AvatarTone {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 97;
  }
  return AVATAR_TONES[hash % AVATAR_TONES.length] ?? 'violet';
}
