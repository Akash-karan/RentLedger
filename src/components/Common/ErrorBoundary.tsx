import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    console.error('Unhandled UI error', error);
  }

  render() {
    if (!this.state.hasError) return this.props.children;
    return (
      <div className="min-h-[60vh] flex items-center justify-center px-4">
        <div className="max-w-sm text-center space-y-4">
          <h2 className="font-outfit text-xl font-extrabold text-slate-900 dark:text-white">Something went wrong</h2>
          <p className="text-sm text-slate-500 dark:text-zinc-400">
            This page hit an unexpected error. Your data is safe. Reload to continue.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="btn-primary text-xs py-2 px-4 font-bold cursor-pointer"
          >
            Reload
          </button>
        </div>
      </div>
    );
  }
}
