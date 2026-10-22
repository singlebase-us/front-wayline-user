import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, Check, GitCompareArrows, Minus, Plus, RotateCcw } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { Field } from '@/components/wayline/field';
import { StatusMark } from '@/components/wayline/status-mark';
import { useWorkbench } from '@/context/workbench-context';
import { formatDateTime } from '@/domain/workbench';
import { userFacingError } from '@/lib/api/user-facing-error';

export default function ReviewPage() {
  const { t, i18n } = useTranslation();
  const { requestId = '', changeId = '' } = useParams();
  const {
    requests,
    changes,
    versions,
    reviewDiff,
    loadRequestDetails,
    loadReview,
    confirmChange,
    requestChanges,
    withdrawChange,
    user,
  } = useWorkbench();
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [loading, setLoading] = useState(true);
  const request = requests.find((item) => item.id === requestId);
  const change = changes.find((item) => item.id === changeId && item.requestId === requestId);
  const baseline = versions.find((item) => item.id === change?.baselineVersionId);
  const candidate = versions.find((item) => item.id === change?.candidateVersionId);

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
