import { ModalShell } from './ModalShell';
import type { ConfirmDialogState } from '../types/workout';

interface ConfirmModalProps {
  dialog: ConfirmDialogState;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmModal({
  dialog,
  onCancel,
  onConfirm,
}: ConfirmModalProps) {
  return (
    <ModalShell
      open={dialog.open}
      title={dialog.title}
      onClose={onCancel}
      zIndexClass="z-[70]"
    >
      <p className="mb-6 text-sm leading-relaxed text-[#9BA1AE]">
        {dialog.message}
      </p>
      <div className="flex gap-3">
        <button
          type="button"
          onClick={onCancel}
          className="h-12 flex-1 rounded-xl border border-white/[0.1] bg-[#1F232A] text-sm font-semibold text-[#F4F5F7] transition-colors hover:bg-[#262B34] active:scale-[0.98]"
        >
          Отмена
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className={`h-12 flex-1 rounded-xl text-sm font-bold transition-colors active:scale-[0.98] ${
            dialog.destructive
              ? 'bg-[#F05252] text-white hover:bg-[#DC3D3D]'
              : 'bg-[#10E881] text-[#07120C] hover:bg-[#0CCF72]'
          }`}
        >
          {dialog.confirmLabel ?? 'Подтвердить'}
        </button>
      </div>
    </ModalShell>
  );
}
