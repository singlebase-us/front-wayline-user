import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, GitCompareArrows, History, MessageSquare, PencilLine, PencilRuler } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Field } from '@/components/wayline/field';
import { StatusMark } from '@/components/wayline/status-mark';
import { TaskGraphViewerCanvas } from '@/components/wayline/task-graph-editor-canvas';
import { useWorkbench } from '@/context/workbench-context';
import { formatDateTime, formatDuration, type TaskGraphVersionPayload, type TaskNode } from '@/domain/workbench';
import { cn } from '@/lib/utils';
import { userFacingError } from '@/lib/api/user-facing-error';

type Tab = 'graph' | 'activity' | 'versions';

export default function RequestDetailPage() {
  const { t, i18n } = useTranslation();
  const { requestId = '' } = useParams();
  const { requests, groups, graphs, executions, developers, comments, versions, changes, updateRequestContent, restoreGraphVersion, loadRequestDetails } = useWorkbench();
  const request = requests.find((item) => item.id === requestId);
  const graph = graphs.find((item) => item.requestId === requestId);
  const [tab, setTab] = useState<Tab>('graph');
  const [selectedRef, setSelectedRef] = useState(graph?.nodes[0]?.ref ?? '');
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [contentOpen, setContentOpen] = useState(false);
  const [contentTitle, setContentTitle] = useState('');
  const [contentDescription, setContentDescription] = useState('');
  const [contentSubmitting, setContentSubmitting] = useState(false);
  const contentRequest = useRef<Promise<unknown> | null>(null);
  const selectedNode = graph?.nodes.find((item) => item.ref === selectedRef);
  const selectedExecution = executions.find((item) => item.nodeRef === selectedRef);
  const nodeComments = comments.filter((item) => item.requestId === requestId && item.nodeRef === selectedRef);
  const scopedGroups = groups.filter((item) => item.organizationId === request?.organizationId);
  const requestGroup = scopedGroups.find((item) => item.id === request?.taskGroupId);
  const requestVersions = versions.filter((item) => item.requestId === requestId);
  const publishedVersion = versions.find((item) => item.id === request?.publishedVersionId);
  const currentVersion = versions.find((item) => item.id === request?.currentVersionId);
  const activeChange = changes.find((item) => item.requestId === requestId && item.status === 'waiting_review');
  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadFailed(false);
    void loadRequestDetails(requestId)
      .catch((error: unknown) => {
        if (active) {
          setLoadFailed(true);
          toast.error(userFacingError(error, t));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [loadRequestDetails, requestId, t]);
  useEffect(() => {
    if (!selectedRef && graph?.nodes[0]) setSelectedRef(graph.nodes[0].ref);
  }, [graph, selectedRef]);
  const publishedPayload = useMemo<TaskGraphVersionPayload | null>(() => graph ? {
    schema_version: 'task-graph-version/v1',
    graph: {
      nodes: [
        ...graph.nodes.map((node) => ({
          ref: node.ref,
          type: 'task' as const,
          attributes: {
            title: t(`mock.nodes.${node.ref}.title`, { defaultValue: node.title }),
            description: t(`mock.nodes.${node.ref}.description`, { defaultValue: node.description }),
            estimated_minutes: node.estimatedMinutes,
            estimate_source: node.estimateSource,
          },
        })),
        ...(graph.summary ? [{
          ref: graph.summary.ref,
          type: 'summary' as const,
          attributes: { title: t(`mock.summary.${graph.summary.ref}`, { defaultValue: graph.summary.title }) },
        }] : []),
      ],
      edges: graph.edges.map((edge) => ({ ...edge })),
    },
  } : null, [graph, t]);

  const progress = useMemo(() => {
    if (!graph?.nodes.length) return 0;
    return Math.round((graph.nodes.filter((node) => executions.find((item) => item.nodeRef === node.ref)?.status === 'completed').length / graph.nodes.length) * 100);
  }, [executions, graph]);

  const openContentEditor = () => {
    if (!request) return;
    setContentTitle(request.title);
    setContentDescription(request.description);
    setContentOpen(true);
  };
  const submitContent = (event: FormEvent): void => {
    event.preventDefault();
    if (!request || contentRequest.current || !contentTitle.trim()) return;
    setContentSubmitting(true);
    const pending = updateRequestContent(
      request.id,
      contentTitle,
      contentDescription,
      request.lockVersion,
    );
    contentRequest.current = pending;
    void pending
      .then(() => {
        setContentOpen(false);
        toast.success(t('requestDetail.contentSaved'));
      })
      .catch(async (error: unknown) => {
        await loadRequestDetails(request.id).catch(() => undefined);
        toast.error(userFacingError(error, t));
      })
      .finally(() => {
        if (contentRequest.current === pending) contentRequest.current = null;
        setContentSubmitting(false);
      });
  };

  if (!request) return loading
    ? <div className="wl-centered-page"><div className="wl-loader" /><p>{t('common.loading')}</p></div>
    : <div className="wl-empty wl-empty--panel"><span>{t('requestDetail.notFoundLabel')}</span><h2>{t('requestDetail.notFound')}</h2><Link to="/requests">{t('requestDetail.backToList')}</Link></div>;

  return (
    <div className="wl-page wl-detail-page">
      <Link to="/requests" className="wl-back-link"><ArrowLeft />{t('requestDetail.back')}</Link>
      <header className="wl-detail-header">
        <div><div className="wl-detail-header__meta"><span>{t('requestDetail.reference', { id: request.id.slice(-8).toUpperCase() })}</span><StatusMark status={request.status} /></div><h1>{t(`mock.requests.${request.id}.title`, { defaultValue: request.title })}</h1><p>{t(`mock.requests.${request.id}.description`, { defaultValue: request.description })}</p></div>
        <div className="wl-detail-header__actions"><Button type="button" variant="outline" onClick={openContentEditor}><PencilLine />{t('requestDetail.editContent')}</Button><div className="wl-detail-group"><span>{t('common.taskGroup')}</span><strong>{requestGroup?.isDefault ? t('common.defaultGroup') : t(`mock.groups.${requestGroup?.id ?? ''}`, { defaultValue: requestGroup?.name ?? '—' })}</strong></div></div>
      </header>
      {activeChange && <Link className="wl-inline-review" to={`/requests/${request.id}/reviews/${activeChange.id}`}><GitCompareArrows /><span><strong>{t('requestDetail.reviewTitle')}</strong><small>{t('requestDetail.reviewVersions')}</small></span><span>{t('requestDetail.review')}</span></Link>}
      <div className="wl-detail-stats">
        <div><span>{t('requestDetail.progress')}</span><strong>{progress}%</strong><div className="wl-progress"><i style={{ width: `${progress}%` }} /></div></div>
        <div><span>{t('requestDetail.publishedVersion')}</span><strong>{publishedVersion?.name || t('requestDetail.untitledVersion')}</strong><small>{t('requestDetail.structuralFact')}</small></div>
        <div><span>{t('requestDetail.workspace')}</span><strong>{currentVersion?.name || t('requestDetail.untitledVersion')}</strong><small>{request.currentVersionId === request.publishedVersionId ? t('requestDetail.matchesPublished') : t('requestDetail.unpublished')}</small></div>
        <div><span>{t('requestDetail.updated')}</span><strong>{formatDateTime(request.updatedAt, i18n.resolvedLanguage)}</strong></div>
      </div>
      <div className="wl-tabbar" role="tablist">
        <button className={cn(tab === 'graph' && 'is-active')} onClick={() => setTab('graph')}>{t('requestDetail.graph')}</button>
        <button className={cn(tab === 'activity' && 'is-active')} onClick={() => setTab('activity')}>{t('requestDetail.activity')}</button>
        <button className={cn(tab === 'versions' && 'is-active')} onClick={() => setTab('versions')}>{t('requestDetail.versions')}</button>
      </div>
      {tab === 'graph' && (loading && !graph ? (
        <div className="wl-empty wl-empty--panel"><div className="wl-loader" /><p>{t('requestDetail.graphLoading')}</p></div>
      ) : loadFailed && !graph ? (
        <div className="wl-empty wl-empty--panel"><span>{t('requestDetail.emptyGraphLabel')}</span><h3>{t('common.requestFailed')}</h3></div>
      ) : graph && publishedPayload && publishedPayload.graph.nodes.length > 0 ? (
        <div className="wl-graph-layout">
          <section className="wl-graph-canvas">
            <div className="wl-graph-toolbar"><span>{t('requestDetail.publishedPlanLabel')}</span><span>{t('requestDetail.graphCounts', { tasks: graph.nodes.length, edges: graph.edges.length })}</span><Link className="wl-graph-edit-link" to={`/requests/${request.id}/graph`}><PencilRuler />{t('requestDetail.openEditor')}</Link></div>
            <div className="wl-published-graph-canvas">
              <TaskGraphViewerCanvas
                payload={publishedPayload}
                executions={executions}
                developers={developers}
                selectedNodeId={selectedRef || null}
                onNodeClick={(nodeId) => { if (graph.nodes.some((node) => node.ref === nodeId)) setSelectedRef(nodeId); }}
              />
            </div>
            <div className="wl-graph-legend"><span>{t('requestDetail.graphHelp')}</span><span>{t('requestDetail.selectedHelp')}</span></div>
          </section>
          {selectedNode && <NodeInspector node={selectedNode} execution={selectedExecution} developers={developers} comments={nodeComments} />}
        </div>
      ) : <div className="wl-empty wl-empty--panel"><span>{t('requestDetail.emptyGraphLabel')}</span><h3>{t('requestDetail.emptyGraphTitle')}</h3><p>{t('requestDetail.emptyGraphDescription')}</p><Link className="wl-primary-link wl-empty__action" to={`/requests/${request.id}/graph`}><PencilRuler />{t('requestDetail.openEditor')}</Link></div>)}
      {tab === 'activity' && <ActivityTimeline graph={graph} executions={executions} />}
      {tab === 'versions' && <VersionHistory versions={requestVersions} publishedId={request.publishedVersionId} currentId={request.currentVersionId} onRestore={(versionId) => { void restoreGraphVersion(request.id, versionId).then(() => toast.success(t('requestDetail.restored'))).catch((error: unknown) => toast.error(userFacingError(error, t))); }} />}
      <Dialog open={contentOpen} onOpenChange={(open) => { if (!contentSubmitting) setContentOpen(open); }}><DialogContent className="wl-dialog-wide"><DialogHeader><div className="wl-eyebrow">{t('requestDetail.editContentLabel')}</div><DialogTitle>{t('requestDetail.editContentTitle')}</DialogTitle><DialogDescription>{t('requestDetail.editContentDescription')}</DialogDescription></DialogHeader><form className="wl-form-stack" onSubmit={submitContent} aria-busy={contentSubmitting}><Field label={t('requestDetail.contentTitle')}><Input value={contentTitle} onChange={(event) => setContentTitle(event.target.value)} maxLength={255} required disabled={contentSubmitting} /></Field><Field label={t('requestDetail.contentDescription')}><Textarea rows={7} value={contentDescription} onChange={(event) => setContentDescription(event.target.value)} maxLength={20000} disabled={contentSubmitting} /></Field><DialogFooter><Button type="button" variant="outline" onClick={() => setContentOpen(false)} disabled={contentSubmitting}>{t('common.cancel')}</Button><Button type="submit" className="wl-primary-button" disabled={!contentTitle.trim() || contentSubmitting}><PencilLine />{t(contentSubmitting ? 'requestDetail.savingContent' : 'requestDetail.saveContent')}</Button></DialogFooter></form></DialogContent></Dialog>
    </div>
  );
}

function NodeInspector({ node, execution, developers, comments }: {
  node: TaskNode; execution?: ReturnType<typeof useWorkbench>['executions'][number]; developers: ReturnType<typeof useWorkbench>['developers']; comments: ReturnType<typeof useWorkbench>['comments'];
}) {
  const { t, i18n } = useTranslation();
  const assignees = developers.filter((item) => execution?.assigneeIds.includes(item.id));
  return (
    <aside className="wl-node-inspector">
      <div className="wl-eyebrow">{t('requestDetail.nodeLabel')}</div><h2>{t(`mock.nodes.${node.ref}.title`, { defaultValue: node.title })}</h2><p>{t(`mock.nodes.${node.ref}.description`, { defaultValue: node.description })}</p>
      <dl className="wl-node-facts"><div><dt>{t('requestDetail.status')}</dt><dd>{execution ? <StatusMark status={execution.status} /> : '—'}</dd></div><div><dt>{t('requestDetail.priority')}</dt><dd>{execution ? t(`priority.${execution.priority}`) : '—'}</dd></div><div><dt>{t('requestDetail.estimate')}</dt><dd>{formatDuration(node.estimatedMinutes, t('estimate.pending'))} · {node.estimateSource === 'ai' ? t('estimate.ai') : t('estimate.manual')}</dd></div><div><dt>{t('requestDetail.plannedStart')}</dt><dd>{execution?.plannedStartAt ? formatDateTime(execution.plannedStartAt, i18n.resolvedLanguage) : t('requestDetail.unscheduled')}</dd></div></dl>
      <div className="wl-assignees"><span>{t('requestDetail.assignees')}</span>{assignees.length ? assignees.map((person) => <div key={person.id}><i>{person.initials}</i><span><strong>{person.name}</strong><small>{person.role}</small></span></div>) : <p>{t('requestDetail.unassigned')}</p>}</div>
      <div className="wl-comments"><div className="wl-comments__heading"><span><MessageSquare />{t('requestDetail.comments')}</span><em>{comments.length}</em></div><p className="wl-comments__readonly">{t('requestDetail.commentsReadonly')}</p>{comments.map((item) => <article key={item.id}><header><strong>{item.author || t('requestDetail.deliveryTeam')}</strong><time>{formatDateTime(item.createdAt, i18n.resolvedLanguage)}</time></header><p>{t(`mock.comments.${item.id}`, { defaultValue: item.content })}</p></article>)}{comments.length === 0 && <p className="wl-muted">{t('requestDetail.noComments')}</p>}</div>
    </aside>
  );
}

function ActivityTimeline({ graph, executions }: { graph: ReturnType<typeof useWorkbench>['graphs'][number] | undefined; executions: ReturnType<typeof useWorkbench>['executions'] }) {
  const { t, i18n } = useTranslation();
  if (!graph) return <div className="wl-empty wl-empty--panel"><h3>{t('requestDetail.noActivity')}</h3></div>;
  return <div className="wl-timeline">{[...graph.nodes].reverse().map((node) => { const execution = executions.find((item) => item.nodeRef === node.ref); return <article key={node.ref}><span className="wl-timeline__dot" /><div><small>{execution ? formatDateTime(execution.updatedAt, i18n.resolvedLanguage) : t('requestDetail.waitingSync')}</small><h3>{t(`mock.nodes.${node.ref}.title`, { defaultValue: node.title })}</h3><p>{execution ? t('requestDetail.executionStatus', { status: t(`status.${execution.status}`) }) : t('requestDetail.queued')}</p></div></article>; })}</div>;
}

function VersionHistory({ versions, publishedId, currentId, onRestore }: { versions: ReturnType<typeof useWorkbench>['versions']; publishedId: string; currentId: string; onRestore: (versionId: string) => void }) {
  const { t, i18n } = useTranslation();
  return <div className="wl-version-list">{versions.map((version) => <article key={version.id}><span className="wl-version-marker" /><div><div className="wl-version-title"><strong>{t(`mock.versions.${version.id}.name`, { defaultValue: version.name || t('requestDetail.untitledVersion') })}</strong>{version.id === currentId && <em>{t('requestDetail.current')}</em>}{version.id === publishedId && <em>{t('requestDetail.published')}</em>}</div><p>{t(`mock.versions.${version.id}.description`, { defaultValue: version.description })}</p><small>{t('requestDetail.versionMeta', { count: version.nodeCount, date: formatDateTime(version.createdAt, i18n.resolvedLanguage) })}</small>{version.id !== currentId && <button type="button" className="wl-version-restore" onClick={() => onRestore(version.id)}><History />{t('requestDetail.restore')}</button>}</div></article>)}</div>;
}

