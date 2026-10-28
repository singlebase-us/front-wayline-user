import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { ArrowLeft, Check, GitCompareArrows, Minus, Plus, RotateCcw, ScanSearch } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Field } from '@/components/wayline/field';
import { StatusMark } from '@/components/wayline/status-mark';
import { TaskGraphViewerCanvas } from '@/components/wayline/task-graph-editor-canvas';
import { useWorkbench } from '@/context/workbench-context';
import { buildTaskGraphApprovalPreview, taskGraphNodeDiffValue, type TaskGraphNodeDiffField, type TaskGraphNodeVisualChange } from '@/domain/task-graph-approval-preview';
import { formatDateTime, type TaskGraphVersionNode } from '@/domain/workbench';
import { userFacingError } from '@/lib/api/user-facing-error';

export default function ReviewPage() {
  const { t, i18n } = useTranslation();
  const { requestId = '', changeId = '' } = useParams();
  const {
    requests,
    changes,
    versions,
    executions,
    developers,
    reviewDiff,
    loadRequestDetails,
    loadReview,
    loadVersion,
    confirmChange,
    requestChanges,
    withdrawChange,
    user,
  } = useWorkbench();
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedPreviewNodeRef, setSelectedPreviewNodeRef] = useState<string | null>(null);
  const request = requests.find((item) => item.id === requestId);
  const change = changes.find((item) => item.id === changeId && item.requestId === requestId);
  const baseline = versions.find((item) => item.id === change?.baselineVersionId);
  const candidate = versions.find((item) => item.id === change?.candidateVersionId);
  const approvalPreview = useMemo(
    () => baseline?.versionPayload ? buildTaskGraphApprovalPreview(baseline.versionPayload, reviewDiff.graph) : null,
    [baseline, reviewDiff.graph],
  );
  const baselineVersionId = baseline && !baseline.versionPayload ? baseline.id : null;

  useEffect(() => {
    // 版本列表只含摘要，基线不是当前/发布版本时需单独读取任务图。
    if (!baselineVersionId) return;
    void loadVersion(requestId, baselineVersionId).catch((error: unknown) => toast.error(userFacingError(error, t)));
  }, [baselineVersionId, loadVersion, requestId, t]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    void Promise.all([loadRequestDetails(requestId), loadReview(requestId, changeId)])
      .catch((error: unknown) => {
        if (active) toast.error(userFacingError(error, t));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [changeId, loadRequestDetails, loadReview, requestId, t]);

  useEffect(() => {
    if (!approvalPreview) {
      setSelectedPreviewNodeRef(null);
      return;
    }
    const changedNodeRefs = Object.keys(approvalPreview.changes.nodes);
    setSelectedPreviewNodeRef(
      changedNodeRefs.find((ref) => approvalPreview.changes.nodes[ref]?.kind === 'updated')
      ?? changedNodeRefs[0]
      ?? null,
    );
  }, [approvalPreview]);

  if (!request || !change) return loading
    ? <div className="wl-centered-page"><div className="wl-loader" /><p>{t('common.loading')}</p></div>
    : <div className="wl-centered-page"><h1>{t('review.notFound')}</h1><Link to="/requests">{t('review.backToList')}</Link></div>;
  const actionable = change.status === 'waiting_review';
  const submitFeedback = async (event: FormEvent) => {
    event.preventDefault();
    if (!feedback.trim()) return;
    try {
      await requestChanges(change.id, feedback.trim());
      setFeedbackOpen(false);
      toast.success(t('review.feedbackSubmitted'));
    } catch (error) {
      toast.error(userFacingError(error, t));
    }
  };

  return (
    <div className="wl-page wl-review-page">
      <Link to={`/requests/${request.id}`} className="wl-back-link"><ArrowLeft />{t('review.back')}</Link>
      <header className="wl-review-header"><div><div className="wl-eyebrow">{t('review.reference', { id: change.id.slice(-8).toUpperCase() })}</div><h1>{t('review.title')}</h1><p>{t(`mock.requests.${request.id}.title`, { defaultValue: request.title })}</p></div><StatusMark status={change.status} /></header>
      <section className="wl-version-compare"><div><small>{t('review.baseline')}</small><strong>{baseline ? t(`mock.versions.${baseline.id}.name`, { defaultValue: baseline.name }) : t('review.baseline')}</strong></div><GitCompareArrows /><div><small>{t('review.candidate')}</small><strong>{candidate ? t(`mock.versions.${candidate.id}.name`, { defaultValue: candidate.name }) : t('review.candidate')}</strong></div></section>
      <section className="wl-confirmation-grid">
        <div className={change.adminConfirmed ? 'is-confirmed' : ''}><span>{change.adminConfirmed ? <Check /> : <RotateCcw />}</span><div><small>WAYLINE</small><strong>{change.adminConfirmed ? t('review.confirmed') : t('review.internalPending')}</strong></div></div>
        <div className={change.userConfirmed ? 'is-confirmed' : ''}><span>{change.userConfirmed ? <Check /> : <RotateCcw />}</span><div><small>{t('review.youLabel')} · {user?.displayName}</small><strong>{change.userConfirmed ? t('review.confirmed') : t('review.decisionPending')}</strong></div></div>
      </section>
      {approvalPreview && (
        <section className="wl-approval-preview-section">
          <div className="wl-section-heading">
            <div><div className="wl-eyebrow">{t('review.preview.eyebrow')}</div><h2>{t('review.preview.title')}</h2></div>
            <span>{t('review.preview.summary', { nodes: Object.keys(approvalPreview.changes.nodes).length, edges: Object.keys(approvalPreview.changes.edges).length })}</span>
          </div>
          <div className="wl-approval-preview__toolbar">
            <div className="wl-approval-preview__legend">
              <span className="is-added"><i />{t('review.preview.added')}</span>
              <span className="is-removed"><i />{t('review.preview.removed')}</span>
              <span className="is-updated"><i />{t('review.preview.updated')}</span>
            </div>
          </div>
          <div className="wl-approval-preview__layout">
            <div className="wl-approval-preview__canvas">
              <TaskGraphViewerCanvas
                payload={approvalPreview.payload}
                changes={approvalPreview.changes}
                executions={executions}
                developers={developers}
                selectedNodeId={selectedPreviewNodeRef}
                onNodeClick={setSelectedPreviewNodeRef}
              />
            </div>
            <ApprovalNodeDiff change={selectedPreviewNodeRef ? approvalPreview.changes.nodes[selectedPreviewNodeRef] : undefined} />
          </div>
        </section>
      )}
      <section className="wl-diff-section"><div className="wl-section-heading"><div><div className="wl-eyebrow">{t('review.changesLabel')}</div><h2>{t('review.changesTitle')}</h2></div><span>+{reviewDiff.added.length} ~{reviewDiff.updated.length} -{reviewDiff.removed.length}</span></div>
        {reviewDiff.added.map((item) => <article key={item.ref} className="wl-diff-card wl-diff-card--added"><span><Plus /></span><div><small>{t('review.added', { ref: item.ref })}</small><h3>{t(`mock.diff.${item.ref}.title`, { defaultValue: item.title })}</h3><p>{t('review.estimateAdded', { estimate: item.estimate })}</p></div></article>)}
        {reviewDiff.updated.map((item) => <article key={item.ref} className="wl-diff-card wl-diff-card--updated"><span>~</span><div><small>{t('review.updated', { ref: item.ref })}</small><h3>{t('review.acceptanceChanged')}</h3><div className="wl-code-diff"><p><Minus />{t(`mock.diff.${item.ref}.before`, { defaultValue: item.before })}</p><p><Plus />{t(`mock.diff.${item.ref}.after`, { defaultValue: item.after })}</p></div></div></article>)}
        {reviewDiff.removed.map((item) => <article key={item.ref} className="wl-diff-card"><span><Minus /></span><div><small>{t('review.removed', { ref: item.ref })}</small><h3>{t(`mock.diff.${item.ref}.title`, { defaultValue: item.title })}</h3></div></article>)}
      </section>
      {change.feedback && <div className="wl-feedback"><small>{t('review.feedback')}</small><p>{change.feedback}</p></div>}
      <footer className="wl-review-actions"><div><strong>{actionable ? t('review.actionable') : t('review.ended')}</strong><small>{t('review.exactCandidate')}</small></div>{actionable && <div><Button variant="outline" onClick={() => { void withdrawChange(change.id).catch((error: unknown) => toast.error(userFacingError(error, t))); }}>{t('review.withdraw')}</Button><Button variant="outline" onClick={() => setFeedbackOpen(true)}>{t('review.requestChanges')}</Button><Button className="wl-primary-button" onClick={() => { void confirmChange(change.id).then(() => toast.success(t('review.confirmedToast'))).catch((error: unknown) => toast.error(userFacingError(error, t))); }}><Check />{t('review.confirm')}</Button></div>}</footer>
      <Dialog open={feedbackOpen} onOpenChange={setFeedbackOpen}><DialogContent><DialogHeader><DialogTitle>{t('review.feedbackTitle')}</DialogTitle><DialogDescription>{t('review.feedbackDescription')}</DialogDescription></DialogHeader><form onSubmit={submitFeedback} className="wl-form-stack"><Field label={t('review.feedback')}><Textarea rows={6} value={feedback} onChange={(event) => setFeedback(event.target.value)} maxLength={20000} required /></Field><DialogFooter><Button type="button" variant="outline" onClick={() => setFeedbackOpen(false)}>{t('common.cancel')}</Button><Button className="wl-primary-button" type="submit">{t('review.submitFeedback')}</Button></DialogFooter></form></DialogContent></Dialog>
      <p className="wl-review-timestamp">{t('review.timestamps', { created: formatDateTime(change.createdAt, i18n.resolvedLanguage), updated: formatDateTime(change.updatedAt, i18n.resolvedLanguage) })}</p>
    </div>
  );
}

function ApprovalNodeDiff({ change }: { change?: TaskGraphNodeVisualChange }) {
  const { t } = useTranslation();
  if (!change) {
    return (
      <aside className="wl-approval-preview__inspector">
        <div className="wl-approval-preview__empty"><ScanSearch /><strong>{t('review.preview.selectNode')}</strong><p>{t('review.preview.selectNodeHint')}</p></div>
      </aside>
    );
  }
  return (
    <aside className="wl-approval-preview__inspector">
      <div className="wl-approval-preview__inspector-head">
        <span>{t(`review.preview.nodeKinds.${change.kind}`)}</span>
        <strong>{change.after?.ref ?? change.before?.ref}</strong>
      </div>
      <div className="wl-approval-preview__fields">
        {change.changedFields.map((field) => (
          <div key={field} className={`is-${change.kind}`}>
            <span>{t(`review.preview.fields.${field}`)}</span>
            {change.kind === 'updated' ? (
              <div className="wl-approval-preview__value-change">
                <del>{formatNodeDiffValue(change.before, field, t)}</del>
                <strong>{formatNodeDiffValue(change.after, field, t)}</strong>
              </div>
            ) : (
              <strong>{formatNodeDiffValue(change.after ?? change.before, field, t)}</strong>
            )}
          </div>
        ))}
      </div>
    </aside>
  );
}

function formatNodeDiffValue(
  node: TaskGraphVersionNode | undefined,
  field: TaskGraphNodeDiffField,
  t: ReturnType<typeof useTranslation>['t'],
): string {
  if (!node) return '—';
  const value = taskGraphNodeDiffValue(node, field);
  if (field === 'estimated_minutes') return typeof value === 'number' ? t('review.preview.minutes', { count: value }) : t('review.preview.notSet');
  if (field === 'estimate_source') return value === 'manual' ? t('review.preview.manual') : value === 'ai' ? 'AI' : t('review.preview.notSet');
  if (field === 'type') return value === 'task' ? t('review.preview.task') : t('review.preview.summaryNode');
  return typeof value === 'string' && value ? value : '—';
}
