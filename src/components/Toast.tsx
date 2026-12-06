interface ToastProps {
  message: string | null;
}

export function Toast({ message }: ToastProps) {
  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="pointer-events-none fixed inset-x-0 bottom-[132px] z-[80] flex justify-center px-4 lg:bottom-8"
    >
      {message && (
        <div className="animate-toast-in rounded-xl border border-white/[0.12] bg-[#1A1D22]/95 px-4 py-2.5 text-xs font-semibold tracking-wide text-[#F4F5F7] shadow-2xl backdrop-blur-md">
          {message}
        </div>
      )}
    </div>
  );
}
