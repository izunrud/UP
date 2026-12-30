import { useEffect, useState, type ReactNode } from 'react';

interface ModalShellProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  maxWidthClass?: string;
  zIndexClass?: string;
}

export function ModalShell({
  open,
  title,
  onClose,
  children,
  footer,
  maxWidthClass = 'max-w-md',
  zIndexClass = 'z-50',
}: ModalShellProps) {
  const [viewportState, setViewportState] = useState<{
    height: number | null;
    keyboardOpen: boolean;
  }>({ height: null, keyboardOpen: false });

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  useEffect(() => {
    if (!open) return;
    const updateViewport = () => {
      const vv = window.visualViewport;
      if (!vv) {
        setViewportState({ height: null, keyboardOpen: false });
        return;
      }
      const keyboardOpen = vv.height < window.innerHeight * 0.78;
      setViewportState({
        height: Math.round(vv.height),
        keyboardOpen,
      });
    };
    updateViewport();
    window.visualViewport?.addEventListener('resize', updateViewport);
    return () => {
      window.visualViewport?.removeEventListener('resize', updateViewport);
    };
  }, [open]);

  if (!open) return null;

  const sheetMaxHeight = viewportState.height
    ? `${Math.max(280, Math.round(viewportState.height * 0.9))}px`
    : '88dvh';
  const bottomPadClass = viewportState.keyboardOpen
    ? 'pb-3'
    : 'pb-safe-modal sm:pb-5';

  return (
    <div
      className={`fixed inset-0 ${zIndexClass} flex items-end justify-center sm:items-center sm:p-4`}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        onClick={onClose}
        className="animate-modal-fade fixed inset-0 bg-black/70 backdrop-blur-xs"
        aria-hidden="true"
      />

      <div
        style={{ maxHeight: sheetMaxHeight }}
        className={`animate-modal-sheet relative z-10 flex w-full ${maxWidthClass} flex-col overflow-hidden rounded-t-3xl border border-white/[0.08] bg-[#171A20] shadow-2xl sm:rounded-2xl`}
      >
        {/* Mobile drag handle indicator */}
        <div
          className="flex shrink-0 justify-center pt-2.5 pb-0.5 sm:hidden"
          aria-hidden="true"
        >
          <div className="h-1 w-9 rounded-full bg-white/[0.16]" />
        </div>

        <div className="shrink-0 px-5 pt-2.5 pb-3 sm:pt-4">
          <h2 className="text-base font-bold tracking-tight text-[#F4F5F7]">
            {title}
          </h2>
        </div>

        <div
          className={`min-h-0 flex-1 overflow-y-auto px-5 ${
            footer ? 'pb-4' : `${bottomPadClass} sm:pb-5`
          }`}
        >
          {children}
        </div>

        {footer && (
          <div
            className={`${bottomPadClass} shrink-0 border-t border-white/[0.06] bg-[#171A20] px-5 pt-3`}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
