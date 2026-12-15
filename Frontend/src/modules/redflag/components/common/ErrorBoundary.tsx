import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Button, Card } from '../../../../ui';

interface Props {
  children: ReactNode;
  fallbackTitle?: string;
  onReset?: () => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = {
    hasError: false,
    error: null,
    errorInfo: null,
  };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught an unhandled error:', error, errorInfo);
    (this as any).setState({ errorInfo });
  }

  handleReset = () => {
    (this as any).setState({ hasError: false, error: null, errorInfo: null });
    const props = (this as any).props as Props;
    if (props.onReset) {
      props.onReset();
    }
  };

  render() {
    const props = (this as any).props as Props;
    const state = this.state;

    if (state.hasError) {
      return (
        <Card className="p-6 m-4 max-w-2xl mx-auto space-y-4" stripe="danger">
          <div className="flex items-center gap-3 text-danger-ink">
            <AlertTriangle className="w-6 h-6 shrink-0" />
            <div>
              <h2 className="text-base font-semibold text-ink">
                {props.fallbackTitle || 'Red Flag view encountered an issue'}
              </h2>
              <p className="text-xs text-ink-muted">
                The component encountered an unexpected error while rendering.
              </p>
            </div>
          </div>

          <div className="p-3 bg-sunken rounded-md border border-line text-xs text-ink overflow-auto max-h-48">
            <div className="font-semibold text-danger-ink mb-1">
              {state.error?.name}: {state.error?.message}
            </div>
            {state.errorInfo?.componentStack && (
              <pre className="text-xs text-ink-muted whitespace-pre-wrap leading-tight mt-2 font-code">
                {state.errorInfo.componentStack.trim()}
              </pre>
            )}
          </div>

          <div className="flex items-center gap-2">
            <Button type="button" variant="danger" size="sm" icon={RefreshCw} onClick={this.handleReset}>
              Try again
            </Button>
            <Button type="button" variant="secondary" size="sm" onClick={() => window.location.reload()}>
              Reload page
            </Button>
          </div>
        </Card>
      );
    }

    return props.children;
  }
}

export default ErrorBoundary;
