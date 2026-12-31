interface ToastProps {
  message: string | null;
}

export function Toast({ message }: ToastProps) {
  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="pointer-events-none fixed inset-x-0 bottom-[calc(var(--bottom-nav-height)+16px)] z-[80] flex justify-center px-4 lg:bottom-6"
    >
      {message && (
        <div className="animate-toast-in rounded-xl border border-white/[0.11] bg-[#202020]/95 px-4 py-2.5 text-xs font-semibold tracking-wide text-[#F5F5F5] shadow-2xl backdrop-blur-md">
          {message}
        </div>
      )}
    </div>
  );
}
