import { useState } from 'react';
import type { User } from 'firebase/auth';
import { Cloud, Download, Loader2, LogOut, Share } from 'lucide-react';
import { ModalShell } from './ModalShell';

interface AccountModalProps {
  open: boolean;
  user: User | null;
  authBusy: boolean;
  authError: string | null;
  workoutsCount: number;
  templatesCount: number;
  canShowInstallUi: boolean;
  canPromptInstall: boolean;
  isIosSafari: boolean;
  onInstallApp: () => void;
  onClose: () => void;
  onSignInGoogle: () => void;
  onSignOut: () => void;
}

export function GoogleLogo({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.47a5.53 5.53 0 0 1-2.4 3.63v3.01h3.88c2.27-2.09 3.54-5.17 3.54-8.88Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.88-3.01c-1.07.72-2.44 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.28A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.28v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.38l4-3.1Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.77c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.62l4 3.1c.95-2.84 3.6-4.95 6.72-4.95Z"
      />
    </svg>
  );
}

export function AccountModal({
  open,
  user,
  authBusy,
  authError,
  workoutsCount,
  templatesCount,
  canShowInstallUi,
  canPromptInstall,
  isIosSafari,
  onInstallApp,
  onClose,
  onSignInGoogle,
  onSignOut,
}: AccountModalProps) {
  const [failedPhotoUrl, setFailedPhotoUrl] = useState<string | null>(null);

  const initial = (
    user?.displayName?.trim()?.[0] ||
    user?.email?.trim()?.[0] ||
    'U'
  ).toUpperCase();

  const hasLocalData = !user && (workoutsCount > 0 || templatesCount > 0);
  const showPhoto = Boolean(user?.photoURL && failedPhotoUrl !== user.photoURL);

  return (
    <ModalShell
      open={open}
      title="Профиль"
      onClose={onClose}
      footer={
        user ? (
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="h-11 rounded-xl border border-white/[0.11] bg-[#202020] text-sm font-semibold text-[#F5F5F5] transition-colors hover:bg-[#2A2A2A] active:scale-[0.98]"
            >
              Закрыть
            </button>
            <button
              type="button"
              onClick={onSignOut}
              disabled={authBusy}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-white/[0.11] bg-[#202020] text-sm font-semibold text-[#F05252] transition-colors hover:bg-[#2A2A2A] active:scale-[0.98] disabled:opacity-50"
            >
              {authBusy ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LogOut className="h-4 w-4" strokeWidth={2} />
              )}
              <span>Выйти</span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onClose}
            className="h-11 w-full rounded-xl border border-white/[0.11] bg-[#202020] text-sm font-semibold text-[#F5F5F5] transition-colors hover:bg-[#2A2A2A] active:scale-[0.98]"
          >
            Закрыть
          </button>
        )
      }
    >
      {user ? (
        <div className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#111111]">
          {/* Centered Profile Hero */}
          <div className="flex flex-col items-center px-5 pt-5 pb-4 text-center">
            <div className="relative">
              {showPhoto ? (
                <img
                  src={user.photoURL!}
                  alt={user.displayName || 'Аватар'}
                  referrerPolicy="no-referrer"
                  onError={() => setFailedPhotoUrl(user.photoURL)}
                  className="h-16 w-16 rounded-full border border-white/[0.12] object-cover"
                />
              ) : (
                <div className="flex h-16 w-16 items-center justify-center rounded-full border border-white/[0.12] bg-[#202020] text-xl font-extrabold text-[#F5F5F5]">
                  {initial}
                </div>
              )}
              <span
                aria-hidden="true"
                className="absolute right-0.5 bottom-0.5 h-3.5 w-3.5 rounded-full bg-[#10E881] ring-2 ring-[#111111]"
              />
            </div>

            <div className="mt-3 w-full truncate text-base font-bold tracking-tight text-[#F5F5F5]">
              {user.displayName || 'Пользователь Google'}
            </div>
            {user.email && (
              <div className="mt-0.5 w-full truncate text-xs text-[#71717A]">
                {user.email}
              </div>
            )}

            <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-white/[0.07] bg-[#191919] px-3 py-1 text-[11px] font-medium text-[#A1A1AA]">
              <Cloud
                className="h-3.5 w-3.5 shrink-0 text-[#10E881]"
                strokeWidth={2}
                aria-hidden="true"
              />
              <span>Облачная синхронизация активна</span>
            </div>
          </div>

          {/* Integrated Stats Strip */}
          <div className="grid grid-cols-2 divide-x divide-white/[0.06] border-t border-white/[0.06] bg-[#141414]">
            <div className="px-4 py-3 text-center">
              <div className="font-mono text-lg font-extrabold tabular-nums text-[#F5F5F5]">
                {workoutsCount}
              </div>
              <div className="mt-0.5 text-[11px] font-medium text-[#71717A]">
                Тренировок
              </div>
            </div>
            <div className="px-4 py-3 text-center">
              <div className="font-mono text-lg font-extrabold tabular-nums text-[#F5F5F5]">
                {templatesCount}
              </div>
              <div className="mt-0.5 text-[11px] font-medium text-[#71717A]">
                Шаблонов
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <div className="flex flex-col items-center rounded-2xl border border-white/[0.08] bg-[#111111] px-5 py-5 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-white/[0.09] bg-[#191919]">
              <Cloud
                className="h-5 w-5 text-[#10E881]"
                strokeWidth={2}
                aria-hidden="true"
              />
            </div>

            <div className="mt-3 text-sm font-bold text-[#F5F5F5]">
              Облачная синхронизация
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[#A1A1AA]">
              Войдите через Google, чтобы история тренировок, статистика и
              шаблоны сохранялись в облаке и не терялись при смене телефона.
            </p>

            {hasLocalData && (
              <div className="mt-3.5 w-full rounded-xl border border-white/[0.07] bg-[#191919] px-3 py-2 text-left text-[11px] leading-relaxed text-[#D4D4D8]">
                На устройстве уже есть записи (тренировок: {workoutsCount},
                шаблонов: {templatesCount}). После входа они автоматически
                перенесутся в аккаунт.
              </div>
            )}

            {authError && (
              <div
                role="alert"
                className="mt-3.5 w-full rounded-xl border border-[#F05252] bg-[#191919] px-3 py-2 text-left text-xs leading-relaxed text-[#F05252]"
              >
                {authError}
              </div>
            )}

            <button
              type="button"
              onClick={onSignInGoogle}
              disabled={authBusy}
              className="mt-4 inline-flex h-11 w-full items-center justify-center gap-2.5 rounded-xl bg-[#F5F5F5] px-4 text-sm font-bold text-[#0A0A0A] transition-colors hover:bg-white active:scale-[0.98] disabled:opacity-60"
            >
              {authBusy ? (
                <Loader2 className="h-4 w-4 animate-spin text-[#0A0A0A]" />
              ) : (
                <GoogleLogo className="h-4 w-4 shrink-0" />
              )}
              <span>
                {authBusy ? 'Выполняется вход…' : 'Войти через Google'}
              </span>
            </button>
          </div>
        </div>
      )}

      {canShowInstallUi && (
        <div className="mt-3 flex items-center gap-3 rounded-xl border border-white/[0.08] bg-[#111111] p-3">
          <img
            src="./icons/icon-192.png"
            alt=""
            width={36}
            height={36}
            className="h-9 w-9 shrink-0 rounded-lg"
          />
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold text-[#F5F5F5]">
              Приложение на экран телефона
            </div>
            <div className="mt-0.5 text-[11px] leading-snug text-[#A1A1AA]">
              {canPromptInstall ? (
                'Быстрый запуск без адресной строки'
              ) : isIosSafari ? (
                <span className="inline-flex flex-wrap items-center gap-1">
                  <Share
                    className="inline h-3 w-3 text-[#10E881]"
                    aria-hidden="true"
                  />
                  <span>Поделиться → На экран «Домой»</span>
                </span>
              ) : null}
            </div>
          </div>
          {canPromptInstall && (
            <button
              type="button"
              onClick={onInstallApp}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-[#10E881] px-2.5 text-xs font-bold text-[#07120C] transition-colors hover:bg-[#0CCF72] active:scale-[0.97]"
            >
              <Download
                className="h-3.5 w-3.5"
                strokeWidth={2.3}
                aria-hidden="true"
              />
              <span>Установить</span>
            </button>
          )}
        </div>
      )}
    </ModalShell>
  );
}
