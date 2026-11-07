import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

/**
 * Loading placeholders for switching inside the app (pages, tabs, panels).
 * App-wide changes use the global loading screen instead (see global-loading-store).
 * Each wrapper is a polite status region so screen readers still hear "Loading".
 */

function Loading({ className, children }: { className?: string; children: ReactNode }) {
  const { t } = useTranslation();
  return <div className={cn('wl-skeleton', className)} role="status" aria-busy="true" aria-label={t('common.loading')}>{children}</div>;
}

/** Plain text lines; the last one is shorter, like a paragraph. */
export function SkeletonLines({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <Loading className={cn('wl-skeleton--lines', className)}>
      {Array.from({ length: lines }, (_, index) => <Skeleton key={index} className="wl-skeleton__line" style={{ width: index === lines - 1 ? '60%' : '100%' }} />)}
    </Loading>
  );
}

/** A page inside the workspace: title, description, two content blocks. */
export function PageSkeleton() {
  return (
    <Loading className="wl-skeleton--page">
      <Skeleton className="wl-skeleton__title" />
      <Skeleton className="wl-skeleton__line" style={{ width: '42%' }} />
      <Skeleton className="wl-skeleton__block" />
      <Skeleton className="wl-skeleton__block wl-skeleton__block--tall" />
    </Loading>
  );
}

/** Rows of a list (requests, members, ledger entries). */
export function ListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <Loading className="wl-skeleton--list">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="wl-skeleton__row">
          <div><Skeleton className="wl-skeleton__line" style={{ width: '46%' }} /><Skeleton className="wl-skeleton__line wl-skeleton__line--small" style={{ width: '68%' }} /></div>
          <Skeleton className="wl-skeleton__pill" />
        </div>
      ))}
    </Loading>
  );
}

/** A task graph: a few task cards fanning into a final goal. Fills its container. */
export function GraphSkeleton() {
  return (
    <Loading className="wl-skeleton--graph">
      <div className="wl-skeleton__graph-column"><Skeleton className="wl-skeleton__card" /></div>
      <div className="wl-skeleton__graph-column"><Skeleton className="wl-skeleton__card" /><Skeleton className="wl-skeleton__card" /></div>
      <div className="wl-skeleton__graph-column"><Skeleton className="wl-skeleton__card" /></div>
      <div className="wl-skeleton__graph-column"><Skeleton className="wl-skeleton__card wl-skeleton__card--goal" /></div>
    </Loading>
  );
}

/** A conversation thread: author line plus message lines. */
export function ThreadSkeleton({ messages = 2 }: { messages?: number }) {
  return (
    <Loading className="wl-skeleton--thread">
      {Array.from({ length: messages }, (_, index) => (
        <div key={index} className="wl-skeleton__message">
          <Skeleton className="wl-skeleton__line wl-skeleton__line--small" style={{ width: 120 }} />
          <Skeleton className="wl-skeleton__line" />
          <Skeleton className="wl-skeleton__line" style={{ width: '55%' }} />
        </div>
      ))}
    </Loading>
  );
}
