import { X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  text: string;
  undoLabel?: string;
  onUndo?: () => void;
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex items-center gap-3 rounded-lg border border-[#3A3A3C] bg-[#1D1D1F] dark:bg-[#2C2C2E] px-3.5 py-2.5 text-[13px] text-[#F5F5F7] shadow-md"
    >
      <span>{toast.text}</span>
      {toast.onUndo && (
        <button
          type="button"
          onClick={() => {
            toast.onUndo?.();
            onDismiss();
          }}
          className="font-medium text-[#E9B949] hover:opacity-85 transition-opacity cursor-pointer whitespace-nowrap"
        >
          {toast.undoLabel || 'Undo'}
        </button>
      )}
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="text-[#98989D] hover:text-[#F5F5F7] transition-colors cursor-pointer"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
