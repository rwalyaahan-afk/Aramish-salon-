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
            <CheckCircle2 className="h-4 w-4 shrink-0 text-[#C9A24B]" aria-hidden="true" />
          ) : toast.type === 'error' ? (
            <AlertCircle className="h-4 w-4 shrink-0 text-[#E06C65]" aria-hidden="true" />
          ) : (
            <Info className="h-4 w-4 shrink-0 text-[#C9A24B]" aria-hidden="true" />
          );

        const borderClass =
          toast.type === 'error'
            ? 'border-[#E06C65]/45'
            : toast.type === 'success'
              ? 'border-[#C9A24B]/45'
              : 'border-[#F5F5F0]/15';

        return (
          <div
            key={toast.id}
            role={toast.type === 'error' ? 'alert' : 'status'}
            className={`pointer-events-auto flex w-full items-start gap-3 rounded-lg border ${borderClass} bg-[#161616]/95 px-4 py-3 text-sm text-[#F5F5F0] shadow-xl backdrop-blur-md`}
          >
            <div className="mt-0.5">{icon}</div>
            <p className="flex-1 leading-snug">{toast.message}</p>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="rounded p-1 text-[#A6A298] transition-colors hover:text-[#F5F5F0] focus-visible:outline-2 focus-visible:outline-[#C9A24B]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
