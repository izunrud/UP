import { Download, Share, X } from 'lucide-react';

interface InstallAppBannerProps {
  canPromptInstall: boolean;
  isIosSafari: boolean;
  onInstall: () => void;
  onDismiss: () => void;
}

export function InstallAppBanner({
  canPromptInstall,
  isIosSafari,
  onInstall,
  onDismiss,
}: InstallAppBannerProps) {
  return (
    <div
      role="region"
      aria-label="Установка приложения"
      className="mb-3.5 flex items-center gap-3 rounded-2xl border border-white/[0.08] bg-[#121418] px-3.5 py-2.5 shadow-sm"
    >
      <img
        src="./icons/icon-192.png"
        alt=""
        width={36}
        height={36}
        className="h-9 w-9 shrink-0 rounded-xl"
      />

      <div className="min-w-0 flex-1">
        <div className="truncate text-xs font-bold text-[#F4F5F7]">
          Добавить на главный экран
        </div>
        <div className="mt-0.5 text-[11px] leading-snug text-[#9BA1AE]">
          {canPromptInstall ? (
            'Запускайте WORKOUT UP как отдельное приложение'
          ) : isIosSafari ? (
            <span className="inline-flex flex-wrap items-center gap-1">
              <span>Нажмите</span>
              <Share className="inline h-3 w-3 text-[#10E881]" aria-hidden="true" />
              <span>«Поделиться» → «На экран „Домой“»</span>
            </span>
          ) : null}
        </div>
      </div>

      {canPromptInstall && (
        <button
          type="button"
          onClick={onInstall}
          className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-xl bg-[#10E881] px-3 text-xs font-bold text-[#07120C] transition-colors hover:bg-[#0CCF72] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10E881]"
        >
          <Download className="h-3.5 w-3.5" strokeWidth={2.3} aria-hidden="true" />
          <span>Установить</span>
        </button>
      )}

      <button
        type="button"
        onClick={onDismiss}
        aria-label="Скрыть подсказку установки"
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#6E7685] transition-colors hover:bg-white/[0.06] hover:text-[#F4F5F7] focus-visible:outline-2 focus-visible:outline-[#10E881]"
      >
        <X className="h-4 w-4" strokeWidth={2} />
      </button>
    </div>
  );
}
