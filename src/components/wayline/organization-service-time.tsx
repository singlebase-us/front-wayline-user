import { useState } from 'react';
import { Link } from 'react-router';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { ServiceRateTag, useServiceTimeFormat } from '@/components/wayline/service-time';
import { useServicePointAccount, useServicePointLedger } from '@/context/service-points';
import { useWorkbench } from '@/context/workbench-context';
import { servicePointEntryKinds, type ServicePointEntry, type ServicePointEntryKind } from '@/domain/service-points';
import { formatDateTime } from '@/domain/workbench';
import { userFacingError } from '@/lib/api/user-facing-error';
import { cn } from '@/lib/utils';
import { ListSkeleton, SkeletonLines } from '@/components/wayline/skeletons';
import { useDataRefresh } from '@/hooks/use-data-refresh';

type KindFilter = ServicePointEntryKind | 'all';

/** 组织设置页中的服务工时卡片：余额与流水均只读，充值和扣除由交付团队在后台完成。 */
export function OrganizationServiceTime({ organizationId }: { organizationId: string | null }) {
  const { t, i18n } = useTranslation();
  const format = useServiceTimeFormat();
  const [kind, setKind] = useState<KindFilter>('all');
  const account = useServicePointAccount(organizationId);
  const ledger = useServicePointLedger(organizationId, kind);
  const refresh = useDataRefresh<HTMLElement>([account.data, ledger.items], `${organizationId}:${kind}`);

  const loadMore = () => {
    void ledger.loadMore().catch((error: unknown) => toast.error(userFacingError(error, t)));
  };

  return (
    <section ref={refresh} className="wl-settings-card">
      <div className="wl-settings-card__heading"><div><h2>{t('serviceTime.orgTitle')}</h2><p>{t('serviceTime.orgDescription')}</p></div></div>
      {account.status === 'ready' && account.data ? (
        <div className="wl-service-balance">
          <div>
            <span>{t('serviceTime.balance')}</span>
            <strong>{format.duration(account.data.balancePoints)}</strong>
            <small>{format.points(account.data.balancePoints)}</small>
          </div>
          <p>{account.data.updatedAt
            ? t('serviceTime.balanceUpdated', { date: formatDateTime(account.data.updatedAt, i18n.resolvedLanguage) })
            : t('serviceTime.balanceNeverFunded')}</p>
        </div>
      ) : (
        account.status === 'error' ? <p className="wl-quiet-note">{userFacingError(account.error, t)}</p> : <SkeletonLines lines={2} className="wl-skeleton--panel" />
      )}
      <p className="wl-note-text">{t('serviceTime.readonlyOrg')}</p>

      <div className="wl-service-ledger">
        <div className="wl-service-ledger__toolbar">
          <h3>{t('serviceTime.ledgerTitle')}</h3>
          <div className="wl-segmented" role="group" aria-label={t('serviceTime.ledgerFilterAria')}>
            {(['all', ...servicePointEntryKinds] as const).map((value) => (
              <button key={value} type="button" className={cn(kind === value && 'is-active')} aria-pressed={kind === value} onClick={() => setKind(value)}>
                {t(`serviceTime.kindFilter.${value}`)}
              </button>
            ))}
          </div>
        </div>
        {ledger.status === 'loading' ? <ListSkeleton />
          : ledger.status === 'error' ? <p className="wl-quiet-note">{userFacingError(ledger.error, t)}</p>
            : ledger.items.length === 0 ? <p className="wl-quiet-note">{t(kind === 'all' ? 'serviceTime.ledgerEmpty' : 'serviceTime.ledgerEmptyFiltered')}</p>
              : (
                <>
                  <ul className="wl-ledger-list">
                    {ledger.items.map((entry) => <LedgerRow key={entry.id} entry={entry} />)}
                  </ul>
                  {ledger.hasMore && (
                    <button type="button" className="wl-load-more" onClick={loadMore} disabled={ledger.loadingMore}>
                      {t(ledger.loadingMore ? 'serviceTime.loadingMore' : 'serviceTime.loadMore')}
                    </button>
                  )}
                </>
              )}
      </div>
    </section>
  );
}

function LedgerRow({ entry }: { entry: ServicePointEntry }) {
  const { t, i18n } = useTranslation();
  const format = useServiceTimeFormat();
  const { requests } = useWorkbench();
  const request = entry.requestId ? requests.find((item) => item.id === entry.requestId) : undefined;
  const kindLabel = t(`serviceTime.kind.${entry.kind}`);
  const title = entry.kind !== 'task_deduction'
    ? kindLabel
    : request
      ? t(`mock.requests.${request.id}.title`, { defaultValue: request.title })
      : t('serviceTime.unknownRequest');
  const meta = [
    formatDateTime(entry.createdAt, i18n.resolvedLanguage),
    entry.kind === 'task_deduction' ? kindLabel : null,
    entry.workMinutes !== null ? t('serviceTime.worked', { duration: format.duration(entry.workMinutes) }) : null,
  ].filter(Boolean).join(' · ');

  return (
    <li className="wl-ledger-row">
      <div className="wl-ledger-row__main">
        <strong>{entry.requestId && entry.kind === 'task_deduction' ? <Link to={`/requests/${entry.requestId}?tab=service`}>{title}</Link> : title}</strong>
        <small>{meta}</small>
        {entry.note && <p>{entry.note}</p>}
      </div>
      {entry.rate ? <ServiceRateTag rate={entry.rate} /> : <span />}
      <div className={cn('wl-ledger-row__amount', entry.points >= 0 ? 'is-credit' : 'is-debit')}>
        <strong>{format.signedPoints(entry.points)}</strong>
        <small>{format.duration(entry.points)}</small>
      </div>
    </li>
  );
}
