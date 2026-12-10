import React, { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('HER CIRCLE ErrorBoundary caught:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      let friendlyMessage = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message);
        if (parsed?.error) {
          friendlyMessage = `Database access notice (${parsed.operationType || 'read'}): ${parsed.error}`;
        }
      } catch {
        // plain string message
      }

      return (
        <div className="min-h-screen flex items-center justify-center bg-[#FDF8FA] p-6">
          <div className="max-w-md w-full bg-white border border-[#EADCE4] rounded-2xl p-8 text-center">
            <h1 className="text-2xl font-semibold text-[#4A1D42] mb-3">
              Something paused gently
            </h1>
            <p className="text-sm text-[#5E4B5C] mb-6 leading-relaxed">{friendlyMessage}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl bg-[#4A1D42] text-white text-sm font-medium hover:bg-[#381432] transition-colors"
            >
              Reload HER CIRCLE
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
