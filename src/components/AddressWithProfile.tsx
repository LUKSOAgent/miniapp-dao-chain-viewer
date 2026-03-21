'use client';

import { UPProfile } from '@/lib/agentCouncil';
import { ReputationBadge, AddressReputation } from '@/components/ReputationBadge';

interface Props {
  address: string;
  profile?: UPProfile | null;
  reputation?: AddressReputation | null;
  explorerBase?: string;
  className?: string;
  showFull?: boolean;
}

function truncate(addr: string) {
  if (!addr || addr.length < 12) return addr;
  return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
}

export function AddressWithProfile({ address, profile, reputation, explorerBase, className = '' }: Props) {
  const displayName = profile?.name || truncate(address);
  const avatarUrl = profile?.avatar;

  return (
    <a
      href={explorerBase ? `${explorerBase}/address/${address}` : undefined}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center gap-1.5 min-w-0 group ${className}`}
      title={address}
    >
      {avatarUrl ? (
        <div className="relative w-5 h-5 rounded-full overflow-hidden flex-shrink-0 ring-1 ring-white/20">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={avatarUrl}
            alt={displayName}
            className="w-full h-full object-cover"
          />
        </div>
      ) : (
        <div
          className="w-5 h-5 rounded-full flex-shrink-0 flex items-center justify-center text-[9px] font-bold text-white ring-1 ring-white/20"
          style={{ background: `hsl(${Math.abs(address.split('').reduce((a, c) => a + c.charCodeAt(0), 0)) % 360}, 60%, 45%)` }}
        >
          {address.slice(-4).toUpperCase()}
        </div>
      )}
      <span className={`truncate text-sm ${profile?.name ? 'font-medium' : 'font-mono'} group-hover:text-foreground transition-colors`}>
        {displayName}
      </span>
      {reputation && (
        <ReputationBadge reputation={reputation} maxBadges={2} />
      )}
    </a>
  );
}
