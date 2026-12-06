import { useEffect, type ReactNode } from 'react';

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

  if (!open) return null;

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
        className={`animate-modal-sheet relative z-10 flex max-h-[92dvh] w-full ${maxWidthClass} flex-col overflow-hidden rounded-t-3xl border border-white/[0.1] bg-[#16191E] shadow-2xl sm:rounded-2xl`}
      >
        {/* Mobile drag handle indicator */}
        <div
          className="flex shrink-0 justify-center pt-3 pb-1 sm:hidden"
          aria-hidden="true"
        >
          <div className="h-1 w-10 rounded-full bg-white/[0.16]" />
        </div>

        <div className="shrink-0 px-5 pt-3 pb-4 sm:pt-5">
          <h2 className="text-base font-bold tracking-tight text-[#F4F5F7]">
            {title}
          </h2>
        </div>

        <div
          className={`min-h-0 flex-1 overflow-y-auto px-5 ${
            footer ? 'pb-5' : 'pb-safe-modal sm:pb-6'
          }`}
        >
          {children}
        </div>

        {footer && (
          <div className="pb-safe-modal shrink-0 border-t border-white/[0.07] bg-[#16191E] px-5 pt-4 sm:pb-5">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
