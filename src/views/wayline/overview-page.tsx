import { ArrowRight, GitPullRequestArrow, Plus } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { PageHeading } from '@/components/wayline/page-heading';
import { StatusMark } from '@/components/wayline/status-mark';
import { useWorkbench } from '@/context/workbench-context';
import { formatDateTime } from '@/domain/workbench';
import { useEffect } from 'react';
import { useDataRefresh } from '@/hooks/use-data-refresh';

export default function OverviewPage() {
  const { t, i18n } = useTranslation();
  const { currentOrganization, requests, refreshWorkspace } = useWorkbench();
  const refresh = useDataRefresh<HTMLDivElement>(requests, currentOrganization?.id ?? '');
  useEffect(() => { void refreshWorkspace().catch(() => undefined); }, [refreshWorkspace]);
  const navigate = useNavigate();
  const scoped = requests.filter((item) => item.organizationId === currentOrganization?.id).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const activeRequest = scoped.find((item) => item.openChange?.status === 'waiting_review');
  const count = (status: string) => scoped.filter((item) => item.status === status).length;

  return (
    <div className="wl-page">
      <PageHeading title={t('overview.title')} action={<Button className="wl-primary-button" onClick={() => navigate('/requests?create=1')}><Plus />{t('overview.createRequest')}</Button>} />
      {activeRequest?.openChange && (
        <Link to={`/requests/${activeRequest.id}/reviews/${activeRequest.openChange.id}`} className="wl-review-banner">
          <span className="wl-review-banner__icon"><GitPullRequestArrow /></span>
          <span><strong>{t('overview.actionTitle')}</strong><em>{t(`mock.requests.${activeRequest.id}.title`, { defaultValue: activeRequest.title })}</em></span>
          <ArrowRight />
        </Link>
      )}
      <dl className="wl-summary" aria-label={t('overview.summaryAria')}>
        <div><dt>{t('overview.executing')}</dt><dd>{count('developing')}</dd></div>
        <div><dt>{t('overview.planning')}</dt><dd>{count('planning')}</dd></div>
        <div><dt>{t('overview.completed')}</dt><dd>{count('completed')}</dd></div>
      </dl>
      <section className="wl-section">
        <div className="wl-section-heading"><div><h2>{t('overview.recentRequests')}</h2></div><Link to="/requests">{t('overview.viewAll')}</Link></div>
        <div ref={refresh} className="wl-request-list">
          {scoped.slice(0, 4).map((request) => (
            <Link key={request.id} to={`/requests/${request.id}`} className="wl-request-row">
              <span className="wl-request-row__main"><strong>{t(`mock.requests.${request.id}.title`, { defaultValue: request.title })}</strong><small>{t(`mock.requests.${request.id}.description`, { defaultValue: request.description })}</small></span>
              <StatusMark status={request.status} />
              <time>{formatDateTime(request.updatedAt, i18n.resolvedLanguage)}</time>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

