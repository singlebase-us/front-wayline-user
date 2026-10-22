import { ArrowRight, CheckCircle2, CircleDot, Clock3, GitPullRequestArrow, Plus } from 'lucide-react';
import { Link, useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PageHeading } from '@/components/wayline/page-heading';
import { StatusMark } from '@/components/wayline/status-mark';
import { useWorkbench } from '@/context/workbench-context';
import { formatDateTime } from '@/domain/workbench';

export default function OverviewPage() {
  const { t, i18n } = useTranslation();
  const { currentOrganization, requests } = useWorkbench();
  const navigate = useNavigate();
  const scoped = requests.filter((item) => item.organizationId === currentOrganization?.id).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const activeRequest = scoped.find((item) => item.openChange?.status === 'waiting_review');

  return (
    <div className="wl-page">
      <PageHeading eyebrow={t('overview.eyebrow')} title={t('overview.greeting', { name: currentOrganization?.name })} description={t('overview.description')} action={<Button className="wl-primary-button" onClick={() => navigate('/requests?create=1')}><Plus />{t('overview.createRequest')}</Button>} />
      {activeRequest?.openChange && (
        <Link to={`/requests/${activeRequest.id}/reviews/${activeRequest.openChange.id}`} className="wl-review-banner">
          <span className="wl-review-banner__icon"><GitPullRequestArrow /></span>
          <span><small>{t('overview.actionLabel')}</small><strong>{t('overview.actionTitle')}</strong><em>{t('overview.actionDescription')}</em></span>
          <ArrowRight />
        </Link>
      )}
      <section className="wl-metric-grid" aria-label={t('overview.summaryAria')}>
        <Card><CardHeader><CardTitle><CircleDot />{t('overview.executing')}</CardTitle></CardHeader><CardContent><strong>{scoped.filter((item) => item.status === 'developing').length.toString().padStart(2, '0')}</strong><span>{t('overview.visibleRequests')}</span></CardContent></Card>
        <Card><CardHeader><CardTitle><Clock3 />{t('overview.planning')}</CardTitle></CardHeader><CardContent><strong>{scoped.filter((item) => item.status === 'planning').length.toString().padStart(2, '0')}</strong><span>{t('overview.needsPlanning')}</span></CardContent></Card>
        <Card><CardHeader><CardTitle><CheckCircle2 />{t('overview.completed')}</CardTitle></CardHeader><CardContent><strong>{scoped.filter((item) => item.status === 'completed').length.toString().padStart(2, '0')}</strong><span>{t('overview.loadedScope')}</span></CardContent></Card>
      </section>
      <section className="wl-section">
        <div className="wl-section-heading"><div><div className="wl-eyebrow">{t('overview.recentLabel')}</div><h2>{t('overview.recentRequests')}</h2></div><Link to="/requests">{t('overview.viewAll')}</Link></div>
        <div className="wl-request-list">
          {scoped.slice(0, 4).map((request) => (
            <Link key={request.id} to={`/requests/${request.id}`} className="wl-request-row">
              <span className="wl-request-row__id">{request.id.slice(-8).toUpperCase()}</span>
              <span className="wl-request-row__main"><strong>{t(`mock.requests.${request.id}.title`, { defaultValue: request.title })}</strong><small>{t(`mock.requests.${request.id}.description`, { defaultValue: request.description })}</small></span>
              <StatusMark status={request.status} />
              <time>{formatDateTime(request.updatedAt, i18n.resolvedLanguage)}</time>
              <ArrowRight />
            </Link>
          ))}
        </div>
      </section>
      <div className="wl-integrity-note"><span>{t('overview.dataScopeLabel')}</span> {t('overview.dataScope')}</div>
    </div>
  );
}

