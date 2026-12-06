import { useState } from 'react';
import type { User } from 'firebase/auth';
import { Activity, Dumbbell, List, TrendingUp } from 'lucide-react';
import type { ActiveTab } from '../types/workout';
import { GoogleLogo } from './AccountModal';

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

  const firstName = user?.displayName?.trim().split(/\s+/)[0] || 'Аккаунт';
  const showPhoto = Boolean(user?.photoURL && failedPhotoUrl !== user.photoURL);

  return (
    <header className="pt-safe border-b border-white/[0.07] bg-[#090A0C]">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6 lg:h-16 lg:px-8">
        <div className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap select-none">
          <TrendingUp
            className="h-5 w-5 text-[#10E881]"
            strokeWidth={2.5}
            aria-hidden="true"
          />
          <span className="text-lg font-extrabold tracking-tight text-[#F4F5F7]">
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
                    : 'text-[#9BA1AE] hover:text-[#F4F5F7]'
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
              className="h-9 w-[88px] rounded-xl border border-white/[0.06] bg-[#14161A]"
            />
          ) : user ? (
            <button
              type="button"
              onClick={onOpenAccount}
              aria-label="Аккаунт Google"
              className="inline-flex h-9 max-w-[148px] items-center gap-2 rounded-xl border border-[#10E881]/30 bg-[#10E881]/[0.08] pr-3 pl-1.5 text-xs font-bold text-[#F4F5F7] transition-colors hover:bg-[#10E881]/[0.14] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10E881]"
            >
              {showPhoto ? (
                <img
                  src={user.photoURL!}
                  alt=""
                  referrerPolicy="no-referrer"
                  onError={() => setFailedPhotoUrl(user.photoURL)}
                  className="h-6 w-6 shrink-0 rounded-full object-cover"
                />
              ) : (
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#10E881]/20 text-[11px] font-extrabold text-[#10E881]">
                  {initial}
                </span>
              )}
              <span className="truncate">{firstName}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onOpenAccount}
              className="inline-flex h-9 items-center gap-2 rounded-xl border border-white/[0.12] bg-[#1A1D22] px-3 text-xs font-bold text-[#F4F5F7] whitespace-nowrap transition-colors hover:border-white/[0.2] hover:bg-[#23272F] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10E881]"
            >
              <GoogleLogo className="h-3.5 w-3.5 shrink-0" />
              <span>Войти</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
