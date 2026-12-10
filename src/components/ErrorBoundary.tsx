import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * Reusable React ErrorBoundary for isolating rendering or WebGL failures.
 * Supports an optional custom fallback (e.g. `null` for non-critical decorative layers)
 * or renders a clean light-glass recovery card by default.
 */
export class ErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    if (import.meta.env.DEV) {
      console.error('ErrorBoundary caught an error:', error, info);
    }
  }

  render() {
    if (this.state.hasError) {
      if (this.props.fallback !== undefined) {
        return this.props.fallback;
      }

      return (
        <div className="flex min-h-screen items-center justify-center bg-[#F8FBFF] px-4 text-slate-900">
          <div className="liquid-glass max-w-md rounded-3xl p-8 text-center">
            <h1 className="font-display text-2xl font-bold text-slate-900">
              Something went wrong
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              An unexpected error occurred while rendering this view. Please
              reload the page to continue.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="mt-6 rounded-full bg-gradient-amrix px-6 py-2.5 text-[15px] font-semibold text-white shadow-md shadow-blue-600/20"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
