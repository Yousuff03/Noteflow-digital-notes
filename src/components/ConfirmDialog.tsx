interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/40"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby="confirm-dialog-description"
    >
      <div className="w-full max-w-sm rounded-xl border border-[#E5E5EA] dark:border-[#3A3A3C] bg-[#FFFFFF] dark:bg-[#2C2C2E] p-5 shadow-lg">
        <div className="space-y-1.5">
          <h2
            id="confirm-dialog-title"
            className="text-[15px] font-semibold text-[#1D1D1F] dark:text-[#F5F5F7]"
          >
            {title}
          </h2>
          <p
            id="confirm-dialog-description"
            className="text-[13px] leading-relaxed text-[#86868B] dark:text-[#98989D]"
          >
            {message}
          </p>
        </div>

        <div className="mt-5 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-lg border border-[#E5E5EA] dark:border-[#3A3A3C] bg-[#F5F5F7] dark:bg-[#3A3A3C] px-3.5 py-1.5 text-[13px] font-medium text-[#1D1D1F] dark:text-[#F5F5F7] hover:bg-[#E8E8ED] dark:hover:bg-[#48484A] transition-colors cursor-pointer whitespace-nowrap"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-lg bg-[#D70015] dark:bg-[#FF453A] px-3.5 py-1.5 text-[13px] font-medium text-white hover:opacity-90 transition-opacity cursor-pointer whitespace-nowrap"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
