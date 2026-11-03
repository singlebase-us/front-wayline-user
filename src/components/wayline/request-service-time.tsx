import { useState } from 'react';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { ServiceRateTag, useServiceTimeFormat } from '@/components/wayline/service-time';
import { useServicePointDeductions, useServicePointUsage } from '@/context/service-points';
import type { ServicePointUsage } from '@/domain/service-points';
import { formatDateTime } from '@/domain/workbench';
import { userFacingError } from '@/lib/api/user-facing-error';
import { cn } from '@/lib/utils';

/**
 * 需求详情页的"服务工时"标签：按任务展示预估、已用、剩余和已扣点数，以及扣除记录。
 * `taskTitle` 由页面根据已加载的任务图解析，避免为了标题再请求一次。
 */
export function RequestServiceTime({ requestId, taskTitle }: { requestId: string; taskTitle: (nodeRef: string) => string }) {
  const { t } = useTranslation();
  const usage = useServicePointUsage(requestId);
  const [nodeFilter, setNodeFilter] = useState<string | null>(null);

  return (
    <div className="wl-service-panel">
      <div className="wl-integrity-note"><span>{t('serviceTime.readonlyLabel')}</span> {t('serviceTime.readonlyRequest')}</div>
      {usage.status === 'ready' && usage.data ? (
        <UsageOverview usage={usage.data} taskTitle={taskTitle} selectedRef={nodeFilter} onSelect={(ref) => setNodeFilter((current) => current === ref ? null : ref)} />
      ) : usage.status === 'error' ? (
        <div className="wl-empty wl-empty--panel"><span>{t('serviceTime.usageLabel')}</span><h3>{userFacingError(usage.error, t)}</h3></div>
      ) : (
        <div className="wl-empty wl-empty--panel"><div className="wl-loader" /><p>{t('common.loading')}</p></div>
      )}
      <DeductionHistory
        requestId={requestId}
        nodeRef={nodeFilter}
        nodeRefs={usage.data?.nodes.map((node) => node.nodeRef) ?? []}
        taskTitle={taskTitle}
        onNodeChange={setNodeFilter}
      />
    </div>
  );
}

function UsageOverview({ usage, taskTitle, selectedRef, onSelect }: {
  usage: ServicePointUsage;
  taskTitle: (nodeRef: string) => string;
  selectedRef: string | null;
  onSelect: (nodeRef: string) => void;
}) {
  const { t } = useTranslation();
  const format = useServiceTimeFormat();
  const { totals, account } = usage;
  const percent = totals.estimatedMinutes > 0
    ? Math.min(100, Math.round((totals.deductedMinutes / totals.estimatedMinutes) * 100))
    : 0;

  return (
    <>
      <div className="wl-detail-stats">
        <div><span>{t('serviceTime.usedTotal')}</span><strong>{format.duration(totals.deductedMinutes)}</strong><div className="wl-progress"><i style={{ width: `${percent}%` }} /></div><small>{t('serviceTime.usedOfEstimate', { percent })}</small></div>
        <div><span>{t('serviceTime.estimatedTotal')}</span><strong>{format.duration(totals.estimatedMinutes)}</strong><small>{t('serviceTime.estimatedHint')}</small></div>
        <div><span>{t('serviceTime.pointsCharged')}</span><strong>{format.points(totals.deductedPoints)}</strong><small>{t('serviceTime.pointsChargedHint')}</small></div>
        <div><span>{t('serviceTime.orgBalance')}</span><strong>{format.duration(account.balancePoints)}</strong><small>{format.points(account.balancePoints)}</small></div>
      </div>
      <section className="wl-section">
        <div className="wl-section-heading"><div><div className="wl-eyebrow">{t('serviceTime.usageLabel')}</div><h2>{t('serviceTime.usageTitle')}</h2></div><span>{usage.nodes.length ? t('serviceTime.usageHint') : ''}</span></div>
        {usage.nodes.length === 0 ? (
          <div className="wl-empty wl-empty--panel"><span>{t('serviceTime.usageLabel')}</span><h3>{t('serviceTime.noTasks')}</h3></div>
        ) : (
          <div className="wl-usage-table">
            <div className="wl-usage-table__head" aria-hidden="true">
              <span>{t('serviceTime.columnTask')}</span><span>{t('serviceTime.columnEstimate')}</span><span>{t('serviceTime.columnUsed')}</span><span>{t('serviceTime.columnRemaining')}</span><span>{t('serviceTime.columnPoints')}</span>
            </div>
            {usage.nodes.map((node) => (
              <button
                key={node.nodeRef}
                type="button"
                className={cn('wl-usage-row', selectedRef === node.nodeRef && 'is-active')}
                aria-pressed={selectedRef === node.nodeRef}
                onClick={() => onSelect(node.nodeRef)}
              >
                <span className="wl-usage-row__task">
                  <strong>{taskTitle(node.nodeRef)}</strong>
                  {node.overEstimate && <em>{t('serviceTime.overEstimate')}</em>}
                </span>
                <span>{node.estimatedMinutes === null ? t('estimate.pending') : format.duration(node.estimatedMinutes)}</span>
                <span>{format.duration(node.deductedMinutes)}</span>
                <span>{node.remainingMinutes === null ? '—' : format.duration(node.remainingMinutes)}</span>
                <span>{format.points(node.deductedPoints)}</span>
              </button>
            ))}
            <div className="wl-usage-table__total">
              <span>{t('serviceTime.total')}</span>
              <span>{format.duration(totals.estimatedMinutes)}</span>
              <span>{format.duration(totals.deductedMinutes)}</span>
              <span>—</span>
              <span>{format.points(totals.deductedPoints)}</span>
            </div>
          </div>
        )}
        {usage.removedTaskMinutes > 0 && <p className="wl-quiet-note">{t('serviceTime.removedTasksNote', { duration: format.duration(usage.removedTaskMinutes) })}</p>}
      </section>
    </>
  );
}

function DeductionHistory({ requestId, nodeRef, nodeRefs, taskTitle, onNodeChange }: {
  requestId: string;
  nodeRef: string | null;
  nodeRefs: string[];
  taskTitle: (nodeRef: string) => string;
  onNodeChange: (nodeRef: string | null) => void;
}) {
  const { t, i18n } = useTranslation();
  const format = useServiceTimeFormat();
  const deductions = useServicePointDeductions(requestId, nodeRef);
  const options = nodeRef && !nodeRefs.includes(nodeRef) ? [...nodeRefs, nodeRef] : nodeRefs;
  const loadMore = () => {
    void deductions.loadMore().catch((error: unknown) => toast.error(userFacingError(error, t)));
  };

  return (
    <section className="wl-section">
      <div className="wl-section-heading wl-service-history__heading">
        <div><div className="wl-eyebrow">{t('serviceTime.historyLabel')}</div><h2>{t('serviceTime.historyTitle')}</h2></div>
        <label className="wl-compact-select">
          <span>{t('serviceTime.historyFilter')}</span>
          <select value={nodeRef ?? ''} onChange={(event) => onNodeChange(event.target.value || null)}>
            <option value="">{t('serviceTime.allTasks')}</option>
            {options.map((ref) => <option key={ref} value={ref}>{taskTitle(ref)}</option>)}
          </select>
        </label>
      </div>
      <div className="wl-settings-card wl-service-history">
        {deductions.status === 'loading' ? <p className="wl-quiet-note">{t('common.loading')}</p>
          : deductions.status === 'error' ? <p className="wl-quiet-note">{userFacingError(deductions.error, t)}</p>
            : deductions.items.length === 0 ? <p className="wl-quiet-note">{t(nodeRef ? 'serviceTime.historyEmptyTask' : 'serviceTime.historyEmpty')}</p>
              : (
                <>
                  <ul className="wl-ledger-list">
                    {deductions.items.map((item) => (
                      <li className="wl-ledger-row" key={item.id}>
                        <div className="wl-ledger-row__main">
                          <strong>{taskTitle(item.nodeRef)}</strong>
                          <small>{formatDateTime(item.createdAt, i18n.resolvedLanguage)} · {t('serviceTime.worked', { duration: format.duration(item.workMinutes) })}</small>
                          {item.note && <p>{item.note}</p>}
                        </div>
                        <ServiceRateTag rate={item.rate} />
                        <div className="wl-ledger-row__amount is-debit">
                          <strong>{format.signedPoints(-item.chargedPoints)}</strong>
                          <small>{format.duration(-item.chargedPoints)}</small>
                        </div>
                      </li>
                    ))}
                  </ul>
                  {deductions.hasMore && (
                    <button type="button" className="wl-load-more" onClick={loadMore} disabled={deductions.loadingMore}>
                      {t(deductions.loadingMore ? 'serviceTime.loadingMore' : 'serviceTime.loadMore')}
                    </button>
                  )}
                </>
              )}
      </div>
    </section>
  );
}
