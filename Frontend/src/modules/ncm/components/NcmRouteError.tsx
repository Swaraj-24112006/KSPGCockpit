import { ArrowLeft, RefreshCw } from 'lucide-react';
import { isRouteErrorResponse, useNavigate, useRouteError } from 'react-router';
import { Banner, Button, Card } from '../../../ui';

export function NcmRouteError() {
  const error = useRouteError();
  const navigate = useNavigate();

  const message = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText || 'Error'}`
    : error instanceof Error
      ? error.message
      : 'An unexpected error occurred in the NCM workspace.';

  return (
    <div className="min-h-screen bg-canvas text-ink flex items-center justify-center p-6">
      <Card stripe="danger" className="max-w-md w-full space-y-4">
        <Banner tone="danger" title="NCM workspace failed to load">
          {message}
        </Banner>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="primary"
            size="sm"
            icon={RefreshCw}
            onClick={() => window.location.reload()}
          >
            Reload page
          </Button>
          <Button
            variant="secondary"
            size="sm"
            icon={ArrowLeft}
            onClick={() => navigate('/', { replace: true })}
          >
            Go to cockpit
          </Button>
        </div>
      </Card>
    </div>
  );
}
