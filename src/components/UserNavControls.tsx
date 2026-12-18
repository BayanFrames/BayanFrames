import React, { useEffect, useState } from 'react';
import { LogIn, LogOut } from 'lucide-react';
import { AuthUser } from '../services/authClient';
import { Translations } from '../data/i18n';
import { sanitizeMediaUrl } from '../utils/safeUrl';

interface UserNavControlsProps {
  currentUser: AuthUser | null;
  isGuestMode?: boolean;
  onOpenLogin: () => void;
  onSignOut: () => void;
  t: Translations;
}

export const UserNavControls: React.FC<UserNavControlsProps> = ({
  currentUser,
  isGuestMode = false,
  onOpenLogin,
  onSignOut,
  t,
}) => {
  const [imgError, setImgError] = useState(false);

  const safePhotoUrl = sanitizeMediaUrl(currentUser?.photoURL, {
    allowBlob: false,
    allowRelative: true,
    allowSafeDataImage: true,
  });

  useEffect(() => {
    setImgError(false);
  }, [safePhotoUrl]);

  if (!currentUser) {
    return (
      <div className="flex items-center gap-1.5 shrink-0">
        {isGuestMode && (
          <span className="hidden xl:inline-flex items-center px-2 py-1 rounded-md border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#14171F] text-[11px] font-medium text-slate-600 dark:text-zinc-300">
            {t.guestModeBadge}
          </span>
        )}
        <button
          type="button"
          onClick={onOpenLogin}
          aria-label={t.signIn}
          className="bayan-squash-press inline-flex items-center gap-1.5 px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-white/15 text-slate-700 dark:text-zinc-200 hover:border-[#B8862D] dark:hover:border-[#D4A853] hover:text-[#B8862D] dark:hover:text-[#D4A853] whitespace-nowrap shrink-0"
        >
          <LogIn className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span className="hidden min-[460px]:inline">{t.signIn}</span>
        </button>
      </div>
    );
  }

  const displayName = currentUser.name || currentUser.email || 'User';
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  return (
    <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
      <div className="inline-flex items-center gap-1.5 sm:gap-2 px-1.5 sm:px-2 py-1 rounded-full border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-[#14171F]">
        {safePhotoUrl && !imgError ? (
          <img
            src={safePhotoUrl}
            alt={displayName}
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-6 h-6 rounded-full object-cover shrink-0 border border-slate-200 dark:border-white/20"
          />
        ) : (
          <span
            aria-hidden="true"
            className="w-6 h-6 rounded-full bg-[#C9963B]/20 dark:bg-[#D4A853]/20 text-[#9E7122] dark:text-[#D4A853] text-[10px] font-bold flex items-center justify-center shrink-0"
          >
            {initials || 'U'}
          </span>
        )}
        <span className="hidden min-[460px]:inline text-xs font-medium text-slate-800 dark:text-zinc-100 max-w-[72px] sm:max-w-[100px] xl:max-w-[140px] truncate">
          {displayName}
        </span>
      </div>

      <button
        type="button"
        onClick={onSignOut}
        aria-label={t.signOut}
        className="bayan-squash-press inline-flex items-center gap-1.5 px-2 sm:px-2.5 py-1.5 sm:py-2 rounded-lg text-xs font-medium border border-slate-200 dark:border-white/15 text-slate-700 dark:text-zinc-200 hover:border-red-300 dark:hover:border-red-500/40 hover:text-red-600 dark:hover:text-red-300 whitespace-nowrap shrink-0 transition-colors"
      >
        <LogOut className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span className="hidden sm:inline">{t.signOut}</span>
      </button>
    </div>
  );
};
