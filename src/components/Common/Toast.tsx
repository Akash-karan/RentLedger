import React, { useEffect } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';

export interface ToastState {
  type: 'success' | 'error';
  message: string;
}

interface ToastProps {
  toast: ToastState | null;
  onClose: () => void;
}

export const Toast: React.FC<ToastProps> = ({ toast, onClose }) => {
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => {
        onClose();
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [toast, onClose]);

  if (!toast) return null;

  return (
    <div className="fixed top-5 right-5 z-[9999] max-w-sm w-full animate-slide-in-right pointer-events-auto">
      <div className={`p-3.5 rounded-2xl border shadow-2xl flex items-center justify-between space-x-3 text-xs font-semibold backdrop-blur-md transition-all ${
        toast.type === 'success'
          ? 'bg-slate-900/95 dark:bg-zinc-100/95 text-white dark:text-zinc-950 border-slate-800 dark:border-zinc-200'
          : 'bg-rose-900/95 text-white border-rose-800'
      }`}>
        <div className="flex items-center space-x-2.5 truncate">
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4.5 h-4.5 text-emerald-400 dark:text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-4.5 h-4.5 text-rose-400 shrink-0" />
          )}
          <span className="truncate">{toast.message}</span>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-lg hover:bg-white/10 dark:hover:bg-black/10 transition-colors shrink-0 cursor-pointer"
          title="Dismiss"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
