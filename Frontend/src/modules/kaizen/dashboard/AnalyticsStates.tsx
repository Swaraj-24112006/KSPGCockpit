import { RefreshCw } from 'lucide-react';
import { Badge, Banner, Button, Card, EmptyState, Skeleton } from '../../../ui';

export function AnalyticsSkeleton({ height = 'h-64' }: { height?: string; darkMode?: boolean }) {
  return (
    <Card className={`w-full ${height} flex flex-col justify-center gap-3`}>
      <Skeleton className="h-5 w-48" />
      <Skeleton className="h-32 w-full" />
      <Skeleton className="h-4 w-32" />
    </Card>
  );
}

export function AnalyticsError({
  message = 'Failed to load analytics data from server.',
  onRetry,
}: {
  message?: string;
  onRetry?: () => void;
  darkMode?: boolean;
}) {
  return (
    <Banner
      tone="danger"
      title="Analytics service warning"
      action={
        onRetry ? (
          <Button variant="danger" size="sm" icon={RefreshCw} onClick={onRetry}>
            Retry
          </Button>
        ) : undefined
      }
    >
      {message}
    </Banner>
  );
}

export function AnalyticsEmpty({
  title = 'No data available',
  subtitle = 'No continuous improvement entries found for this scope or filter.',
}: {
  title?: string;
  subtitle?: string;
  darkMode?: boolean;
}) {
  return <EmptyState title={title} body={subtitle} />;
}

export function LastUpdatedBadge({
  generatedAt,
  isFetching = false,
}: {
  generatedAt?: string;
  darkMode?: boolean;
  isFetching?: boolean;
}) {
  if (!generatedAt) return null;

  const dateObj = new Date(generatedAt);
  const timeStr = !isNaN(dateObj.getTime())
    ? dateObj.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })
    : generatedAt;

  return (
    <Badge tone={isFetching ? 'warn' : 'ok'} dot>
      Updated {timeStr}
    </Badge>
  );
}
