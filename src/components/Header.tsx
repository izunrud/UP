import { useState } from 'react';
import type { User } from 'firebase/auth';
import { Activity, Dumbbell, List, TrendingUp, User as UserIcon } from 'lucide-react';
import type { ActiveTab } from '../types/workout';

interface HeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  user: User | null;
  authReady: boolean;
  onOpenAccount: () => void;
}

const NAV_ITEMS: { id: ActiveTab; label: string; icon: typeof Dumbbell }[] = [
  { id: 'workout', label: 'Тренировка', icon: Dumbbell },
  { id: 'history', label: 'История', icon: List },
  { id: 'progress', label: 'Статистика', icon: Activity },
];

export function Header({
  activeTab,
  onSelectTab,
  user,
  authReady,
  onOpenAccount,
}: HeaderProps) {
  const [failedPhotoUrl, setFailedPhotoUrl] = useState<string | null>(null);

  const initial = (
    user?.displayName?.trim()?.[0] ||
    user?.email?.trim()?.[0] ||
    'U'
  ).toUpperCase();

  const showPhoto = Boolean(user?.photoURL && failedPhotoUrl !== user.photoURL);

  return (
    <header className="pt-safe border-b border-white/[0.07] bg-[#0A0A0A]">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6 lg:h-16 lg:px-8">
        <div className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap select-none">
          <TrendingUp
            className="h-5 w-5 text-[#10E881]"
            strokeWidth={2.5}
            aria-hidden="true"
          />
          <span className="text-lg font-extrabold tracking-tight text-[#F5F5F5]">
            WORKOUT <span className="text-[#10E881]">UP</span>
          </span>
        </div>

        <nav
          aria-label="Основная навигация"
          className="hidden h-full items-center gap-6 lg:flex"
        >
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => onSelectTab(id)}
                aria-current={active ? 'page' : undefined}
                className={`relative inline-flex h-full items-center gap-2 px-1 text-sm font-semibold whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10E881] ${
                  active
                    ? 'text-[#10E881]'
                    : 'text-[#A1A1AA] hover:text-[#F5F5F5]'
                }`}
              >
                <Icon className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
                <span>{label}</span>
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2px] rounded-t-full bg-[#10E881]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center justify-end">
          {!authReady ? (
            <div
              aria-hidden="true"
              className="h-9 w-9 rounded-full border border-white/[0.08] bg-[#141414]"
            />
          ) : user ? (
            <button
              type="button"
              onClick={onOpenAccount}
              aria-label="Профиль"
              title={user.displayName || user.email || 'Профиль'}
              className="flex h-9 w-9 items-center justify-center overflow-hidden rounded-full border border-white/[0.12] bg-[#202020] text-xs font-extrabold text-[#F5F5F5] transition-colors hover:border-white/[0.22] hover:bg-[#2A2A2A] active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10E881]"
            >
              {showPhoto ? (
                <img
                  src={user.photoURL!}
                  alt=""
                  referrerPolicy="no-referrer"
                  onError={() => setFailedPhotoUrl(user.photoURL)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span>{initial}</span>
              )}
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAccount}
              aria-label="Профиль и вход"
              title="Профиль"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-white/[0.11] bg-[#202020] text-[#A1A1AA] transition-colors hover:border-white/[0.22] hover:bg-[#2A2A2A] hover:text-[#F5F5F5] active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10E881]"
            >
              <UserIcon className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
