import React from 'react';

interface LoadingScreenProps {
  label?: string;
  /** Fill the viewport below the navbar (default) or just the parent. */
  fullPage?: boolean;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({
  label = 'Loading...',
  fullPage = true,
}) => (
  <div
    className={`flex flex-col items-center justify-center gap-4 ${
      fullPage ? 'min-h-[calc(100vh-4rem)]' : 'py-24'
    }`}
    role="status"
    aria-live="polite"
    aria-busy="true"
  >
    <div
      className="h-9 w-9 rounded-full border-2 border-slate-200 dark:border-zinc-700 border-t-slate-900 dark:border-t-zinc-100 animate-spin"
      aria-hidden="true"
    />
    <p className="text-sm font-medium text-slate-500 dark:text-zinc-400">{label}</p>
  </div>
);
