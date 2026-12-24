import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import type { ToastMessage } from '../types/booking';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-20 z-50 flex flex-col items-center gap-2 sm:inset-x-auto sm:bottom-auto sm:right-6 sm:top-20 sm:w-full sm:max-w-sm sm:items-end"
    >
      {toasts.map((toast) => {
        const icon =
          toast.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#D97706]" aria-hidden="true" />
          ) : toast.type === 'error' ? (
            <AlertCircle className="h-4 w-4 shrink-0 text-[#F87171]" aria-hidden="true" />
          ) : (
            <Info className="h-4 w-4 shrink-0 text-[#D97706]" aria-hidden="true" />
          );

        const borderClass =
          toast.type === 'error'
            ? 'border-[#EF4444]/45'
            : toast.type === 'success'
              ? 'border-[#D97706]/45'
              : 'border-[#F4F4F6]/15';

        return (
          <div
            key={toast.id}
            role={toast.type === 'error' ? 'alert' : 'status'}
            className={`pointer-events-auto flex w-full items-start gap-3 rounded-lg border ${borderClass} bg-[#141417]/95 px-4 py-3 text-sm text-[#F4F4F6] shadow-xl backdrop-blur-md`}
          >
            <div className="mt-0.5">{icon}</div>
            <p className="flex-1 leading-snug">{toast.message}</p>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="rounded p-1 text-[#A1A1AA] transition-colors hover:text-[#F4F4F6] focus-visible:outline-2 focus-visible:outline-[#D97706]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
