import { useState, type JSX } from 'react';
import {
  getMemberAvatarTone,
  getMemberInitials,
  resolveMemberAvatarUrl,
} from '../data/member-avatars';

export interface MemberAvatarProps {
  memberId?: string;
  name: string;
  size?: 'sm' | 'md' | 'lg';
}

const AVATAR_SIZE_PX: Record<'sm' | 'md' | 'lg', number> = {
  sm: 28,
  md: 34,
  lg: 48,
};

export function MemberAvatar({ memberId, name, size = 'md' }: MemberAvatarProps): JSX.Element {
  const [failed, setFailed] = useState(false);
  const avatarUrl = resolveMemberAvatarUrl(memberId, name);
  const sizeClass = size === 'sm' ? 'proto-avatar--sm' : size === 'lg' ? 'proto-avatar--lg' : '';
  const px = AVATAR_SIZE_PX[size];

  if (avatarUrl && !failed) {
    return (
      <span className={`proto-avatar proto-avatar--photo ${sizeClass}`.trim()} aria-hidden="true">
        <img
          className="proto-avatar__img"
          src={avatarUrl}
          alt=""
          width={px}
          height={px}
          loading="lazy"
          onError={() => setFailed(true)}
        />
      </span>
    );
  }

  const tone = getMemberAvatarTone(memberId ?? name);
  return (
    <span className={`proto-avatar proto-avatar--${tone} ${sizeClass}`.trim()} aria-hidden="true">
      {getMemberInitials(name)}
    </span>
  );
}
