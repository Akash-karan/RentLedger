import React, { useState, useEffect } from 'react';
import { CheckCircle2, AlertCircle, X } from 'lucide-react';
import { ModalPortal } from './ModalPortal';

export interface ToastItem {
  id: string;
  title: string;
  type?: 'success' | 'error' | 'info';
  duration?: number;
  isExiting?: boolean;
}

type ToastListener = (toasts: ToastItem[]) => void;

class ToastManager {
  private toasts: ToastItem[] = [];
  private listeners: Set<ToastListener> = new Set();
  private timers: Map<string, NodeJS.Timeout> = new Map();

  public subscribe(listener: ToastListener) {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private notify() {
    this.listeners.forEach((l) => l([...this.toasts]));
  }

  /**
   * Imperative API to show a toast message from anywhere in the app
   */
  public show(title: string, type: 'success' | 'error' | 'info' = 'success', duration = 3000) {
    const id = Math.random().toString(36).substring(2, 9);
    const item: ToastItem = { id, title, type, duration };

    // Mark previous toasts as exiting so they fade out smoothly
    this.toasts.forEach((t) => {
      if (!t.isExiting) {
        this.dismiss(t.id);
      }
    });

    this.toasts.push(item);
    this.notify();

    // Auto fade out after display duration
    const timer = setTimeout(() => {
      this.dismiss(id);
    }, duration);
    this.timers.set(id, timer);
  }

  public add(options: { title: string; type?: 'success' | 'error' | 'info'; duration?: number }) {
    this.show(options.title, options.type || 'success', options.duration || 3000);
  }

  public dismiss(id: string) {
    const timer = this.timers.get(id);
    if (timer) {
      clearTimeout(timer);
      this.timers.delete(id);
    }

    const item = this.toasts.find((t) => t.id === id);
    if (!item || item.isExiting) return;

    // Set exit state to trigger CSS slow fade-out transition
    item.isExiting = true;
    this.notify();

    // Remove from array after 650ms slow fade-out completes
    setTimeout(() => {
      this.toasts = this.toasts.filter((t) => t.id !== id);
      this.notify();
    }, 650);
  }
}

export const toast = new ToastManager();

export const Toaster: React.FC = () => {
  const [items, setItems] = useState<ToastItem[]>([]);

  useEffect(() => {
    return toast.subscribe(setItems);
  }, []);

  if (items.length === 0) return null;

  return (
    <ModalPortal>
      <div className="fixed top-20 right-6 z-50 pointer-events-auto space-y-2 w-80 max-w-sm overflow-visible p-1">
        {items.map((item) => (
          <div
            key={item.id}
            className={`p-4 rounded-2xl shadow-xl border backdrop-blur-md flex items-center justify-between space-x-3 transition-all ${
              item.isExiting ? 'animate-toast-fade-out' : 'animate-toast-bounce'
            } ${
              item.type === 'error'
                ? 'bg-rose-950/95 text-white border-rose-800'
                : 'bg-white dark:bg-zinc-900 text-slate-900 dark:text-zinc-100 border-slate-200 dark:border-zinc-800 shadow-slate-900/10'
            }`}
          >
            <div className="flex items-center space-x-3 min-w-0 flex-1">
              {item.type === 'error' ? (
                <AlertCircle className="w-5 h-5 text-rose-500 shrink-0" />
              ) : (
                <div className="w-6 h-6 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
              )}
              <span className="text-xs font-bold font-outfit tracking-wide break-words min-w-0">{item.title}</span>
            </div>

            <button
              onClick={() => toast.dismiss(item.id)}
              className="p-1 rounded-lg text-slate-400 dark:text-zinc-500 hover:text-slate-700 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </ModalPortal>
  );
};

// Legacy compatibility exports
export interface ToastState {
  type: 'success' | 'error' | 'info';
  message: string;
}

export const Toast: React.FC<{ message?: string | null; toast?: ToastState | null; onClose: () => void }> = ({ message, toast: legacyToast, onClose }) => {
  const msg = message || legacyToast?.message;
  useEffect(() => {
    if (msg) {
      toast.show(msg, legacyToast?.type || 'success');
      onClose();
    }
  }, [msg, legacyToast, onClose]);

  return null;
};
