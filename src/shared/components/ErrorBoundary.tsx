import { Component, type ErrorInfo, type ReactNode } from 'react';
import { BTN_PRIMARY, BTN_SECONDARY, CARD_CLASS } from '@shared/components/uiStyles';

interface ErrorBoundaryProps {
  children: ReactNode;
  title?: string;
  description?: string;
  fullScreen?: boolean;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected rendering error occurred.',
    };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('UI ErrorBoundary caught:', error, info);
  }

  handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    const wrapperClass = this.props.fullScreen
      ? 'flex min-h-screen items-center justify-center bg-[#F8FAF9] p-6'
      : 'p-6';

    return (
      <div className={wrapperClass}>
        <div className={`${CARD_CLASS} mx-auto max-w-lg p-6 text-center`}>
          <h2 className="text-base font-bold text-[#0F1F17]">
            {this.props.title ?? 'Something went wrong'}
          </h2>
          <p className="mt-2 text-xs leading-relaxed text-[#52635A]">
            {this.props.description ??
              'This section encountered an unexpected error. Your saved data is safe.'}
          </p>
          {this.state.errorMessage && (
            <p className="mt-2 rounded-lg bg-[#F8FAF9] px-3 py-2 font-mono text-[11px] text-rose-700">
              {this.state.errorMessage}
            </p>
          )}
          <div className="mt-5 flex items-center justify-center gap-2">
            <button type="button" onClick={this.handleReset} className={BTN_SECONDARY}>
              Try Again
            </button>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className={BTN_PRIMARY}
            >
              Reload Page
            </button>
          </div>
        </div>
      </div>
    );
  }
}
