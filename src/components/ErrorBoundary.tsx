import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'An unexpected error occurred.' };
  }

  componentDidCatch(error: Error): void {
    console.error('Application ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      let detail = this.state.message;
      try {
        const parsed = JSON.parse(this.state.message) as { error?: string; path?: string };
        if (parsed.error) {
          detail = `${parsed.error}${parsed.path ? ` (${parsed.path})` : ''}`;
        }
      } catch {
        // Not a JSON FirestoreErrorInfo message
      }

      return (
        <div className="min-h-screen bg-[#FBF7F0] dark:bg-[#140D08] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#FFFDF8] dark:bg-[#1E140E] border border-[#E5D4B3] dark:border-[#3A271B] rounded-xl p-8 text-center">
            <AlertTriangle className="w-8 h-8 text-[#9B3B2E] mx-auto mb-4" strokeWidth={1.75} />
            <h1 className="text-xl font-semibold text-[#2B190E] dark:text-[#F6EEDF] mb-2">
              Unable to load panel
            </h1>
            <p className="text-sm text-[#6B5340] dark:text-[#C5B197] mb-6 break-words">{detail}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg bg-[#D9AC54] hover:bg-[#C8983D] text-[#26150B] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
