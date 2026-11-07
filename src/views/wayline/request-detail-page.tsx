import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { ArrowLeft, GitCompareArrows, History, MessageSquare, PencilLine, PencilRuler } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Field } from '@/components/wayline/field';
import { RequestServiceTime } from '@/components/wayline/request-service-time';
import { StatusMark } from '@/components/wayline/status-mark';
import { TaskGraphViewerCanvas } from '@/components/wayline/task-graph-editor-canvas';
import { TaskGraphTreeNav } from '@/components/wayline/task-graph-tree-nav';
import { useWorkbench } from '@/context/workbench-context';
import { formatDateTime, type TaskGraphVersionPayload, type TaskGraphVersionTaskNode } from '@/domain/workbench';
import { cn } from '@/lib/utils';
import { userFacingError } from '@/lib/api/user-facing-error';
import { GraphSkeleton, PageSkeleton, ThreadSkeleton } from '@/components/wayline/skeletons';
import { nodeCommentCacheKey } from '@/context/workbench-helpers';
import { useDataRefresh } from '@/hooks/use-data-refresh';

type Tab = 'graph' | 'communication' | 'activity' | 'versions' | 'service';
type GraphView = 'published' | 'snapshot';

interface InspectableNode {
  ref: string;
  title: string;
  description: string;
  estimatedMinutes: number | null;
  estimateSource: 'manual' | 'ai' | null;
}

export default function RequestDetailPage() {
  const { t, i18n } = useTranslation();
  const { requestId = '' } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { requests, groups, graphs, executionsByRequest, loadedDetails, loadedCommentThreads, developers, comments, versions, changes, updateRequestContent, restoreGraphVersion, loadRequestDetails, loadNodeComments, loadVersion } = useWorkbench();
  const executions = useMemo(() => executionsByRequest[requestId] ?? [], [executionsByRequest, requestId]);
  const request = requests.find((item) => item.id === requestId);
  const graph = graphs.find((item) => item.requestId === requestId);
  // 组织服务工时流水会带 ?tab=service 链接到这里，直接打开对应标签。
  const [tab, setTab] = useState<Tab>(() => {
    const requested = searchParams.get('tab');
    return requested === 'service' || requested === 'communication' ? requested : 'graph';
  });
  // Task whose thread the communication tab shows; follows the graph focus when opened from there.
  const [threadRef, setThreadRef] = useState('');
  const view: GraphView = searchParams.get('snapshot') === 'true' ? 'snapshot' : 'published';
  // Empty = whole plan; the graph opens zoomed out and the reader picks a task.
  const [selectedRef, setSelectedRef] = useState('');
  const [commentsStatus, setCommentsStatus] = useState<'loading' | 'ready' | 'error'>('ready');
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [contentOpen, setContentOpen] = useState(false);
  const [contentTitle, setContentTitle] = useState('');
  const [contentDescription, setContentDescription] = useState('');
  const [contentSubmitting, setContentSubmitting] = useState(false);
  const contentRequest = useRef<Promise<unknown> | null>(null);
  const scopedGroups = groups.filter((item) => item.organizationId === request?.organizationId);
  const requestGroup = scopedGroups.find((item) => item.id === request?.taskGroupId);
  const requestVersions = versions.filter((item) => item.requestId === requestId);
  const publishedVersion = versions.find((item) => item.id === request?.publishedVersionId);
  const currentVersion = versions.find((item) => item.id === request?.currentVersionId);
  const activeChange = changes.find((item) => item.requestId === requestId && item.status === 'waiting_review');
  const switchView = (next: GraphView) => {
    setSearchParams((current) => {
      const nextParams = new URLSearchParams(current);
      if (next === 'snapshot') nextParams.set('snapshot', 'true');
      else nextParams.delete('snapshot');
      return nextParams;
    }, { replace: true });
  };
  const snapshotPayload = currentVersion?.versionPayload ?? null;
  const [snapshotStatus, setSnapshotStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  useEffect(() => {
    if (view !== 'snapshot') return;
    if (snapshotPayload || !request?.currentVersionId) { setSnapshotStatus('idle'); return; }
    let active = true;
    setSnapshotStatus('loading');
    void loadVersion(requestId, request.currentVersionId)
      .then(() => { if (active) setSnapshotStatus('idle'); })
      .catch(() => { if (active) setSnapshotStatus('error'); });
    return () => { active = false; };
  }, [loadVersion, request?.currentVersionId, requestId, snapshotPayload, view]);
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
  const displayPayload = view === 'snapshot' ? snapshotPayload : publishedPayload;
  const hasGraph = Boolean(displayPayload && displayPayload.graph.nodes.length > 0);
  const visibleNodes = useMemo<InspectableNode[]>(() => {
    if (!displayPayload) return [];
    return displayPayload.graph.nodes
      .filter((node): node is TaskGraphVersionTaskNode => node.type === 'task')
      .map((node) => ({
        ref: node.ref,
        title: t(`mock.nodes.${node.ref}.title`, { defaultValue: node.attributes.title }),
        description: t(`mock.nodes.${node.ref}.description`, { defaultValue: node.attributes.description }),
        estimatedMinutes: node.attributes.estimated_minutes,
        estimateSource: node.attributes.estimate_source,
      }));
  }, [displayPayload, t]);
  // Switching between the published plan and the snapshot may drop the focused task.
  useEffect(() => {
    if (selectedRef && !displayPayload?.graph.nodes.some((node) => node.ref === selectedRef)) setSelectedRef('');
  }, [displayPayload, selectedRef]);
  const selectedNode = visibleNodes.find((item) => item.ref === selectedRef);
  // 执行态与沟通记录按节点 ref 存储、与版本无关，正式图和快照展示同一份。
  const selectedExecution = executions.find((item) => item.nodeRef === selectedRef);
  const nodeComments = comments.filter((item) => item.requestId === requestId && item.nodeRef === selectedRef);
  // 沟通记录面板只出现在有执行态的选中节点上，因此其余情况不必发起请求。
  useEffect(() => {
    if (!selectedExecution || !selectedRef) return;
    let active = true;
    setCommentsStatus('loading');
    void loadNodeComments(requestId, selectedRef)
      .then(() => { if (active) setCommentsStatus('ready'); })
      .catch(() => { if (active) setCommentsStatus('error'); });
    return () => { active = false; };
  }, [loadNodeComments, requestId, selectedExecution, selectedRef]);

  const progress = useMemo(() => {
    if (!graph?.nodes.length) return 0;
    return Math.round((graph.nodes.filter((node) => executions.find((item) => item.nodeRef === node.ref)?.status === 'completed').length / graph.nodes.length) * 100);
  }, [executions, graph]);

  // 扣费记录按节点身份累计，节点可能已从正式计划删除；依次从正式图和已加载的版本里找标题。
  const serviceTaskTitle = (nodeRef: string): string => {
    const publishedNode = graph?.nodes.find((node) => node.ref === nodeRef);
    if (publishedNode) return t(`mock.nodes.${nodeRef}.title`, { defaultValue: publishedNode.title });
    for (const version of requestVersions) {
      const versionNode = version.versionPayload?.graph.nodes.find((node) => node.ref === nodeRef);
      if (versionNode) return versionNode.attributes.title;
    }
    return graph ? t('serviceTime.removedTask') : t('requestDetail.nodeLabel');
  };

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
    ? <PageSkeleton />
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
        <button className={cn(tab === 'communication' && 'is-active')} onClick={() => setTab('communication')}>{t('requestDetail.comments')}</button>
        <button className={cn(tab === 'activity' && 'is-active')} onClick={() => setTab('activity')}>{t('requestDetail.activity')}</button>
        <button className={cn(tab === 'versions' && 'is-active')} onClick={() => setTab('versions')}>{t('requestDetail.versions')}</button>
        <button className={cn(tab === 'service' && 'is-active')} onClick={() => setTab('service')}>{t('serviceTime.tab')}</button>
      </div>
      <div className="wl-tab-panel">
      {tab === 'graph' && (
        <div className={cn('wl-graph-layout', !hasGraph && 'is-empty')}>
          <section className="wl-graph-canvas">
            <div className="wl-graph-toolbar"><span>{t(view === 'snapshot' ? 'requestDetail.snapshotPlanLabel' : 'requestDetail.publishedPlanLabel')}</span><ToggleGroup spacing={0} value={[view]} onValueChange={(value) => { const next = value[value.length - 1]; if (next === 'published' || next === 'snapshot') switchView(next); }}><ToggleGroupItem value="published" size="sm" variant="outline" className="text-xs">{t('requestDetail.published')}</ToggleGroupItem><ToggleGroupItem value="snapshot" size="sm" variant="outline" className="text-xs">{t('requestDetail.snapshot')}</ToggleGroupItem></ToggleGroup><span>{hasGraph ? t('requestDetail.graphCounts', { tasks: displayPayload!.graph.nodes.filter((node) => node.type === 'task').length, edges: displayPayload!.graph.edges.length }) : ''}</span>{hasGraph ? <Link className="wl-graph-edit-link" to={`/requests/${request.id}/graph`}><PencilRuler />{t('requestDetail.openEditor')}</Link> : <span />}</div>
            {!hasGraph ? ((loading && !loadedDetails[requestId]) || snapshotStatus === 'loading' ? (
              <GraphSkeleton />
            ) : (loadFailed && !loadedDetails[requestId]) || snapshotStatus === 'error' ? (
              <div className="wl-graph-empty"><h3>{t('common.requestFailed')}</h3></div>
            ) : (
              <div className="wl-graph-empty"><h3>{t('requestDetail.emptyGraphTitle')}</h3><p>{t('requestDetail.emptyGraphDescription')}</p><Link className="wl-primary-link wl-empty__action" to={`/requests/${request.id}/graph`}><PencilRuler />{t('requestDetail.openEditor')}</Link></div>
            )) : (
              <>
                <div className="wl-published-graph-canvas">
                  <TaskGraphViewerCanvas
                    key={`${requestId}:${view}`}
                    payload={displayPayload!}
                    executions={executions}
                    developers={developers}
                    selectedNodeId={selectedRef || null}
                    onNodeClick={setSelectedRef}
                    onPaneClick={() => setSelectedRef('')}
                    guided
                  />
                </div>
                <div className="wl-graph-legend"><span>{t('requestDetail.graphHelp')}</span></div>
              </>
            )}
          </section>
          {hasGraph && (
            <aside className="wl-graph-side">
              <TaskGraphTreeNav payload={displayPayload!} selectedRef={selectedRef || null} onSelect={(ref) => setSelectedRef(ref ?? '')} />
              {selectedNode && selectedExecution && <TaskUpdates comments={nodeComments} commentsStatus={loadedCommentThreads[nodeCommentCacheKey(requestId, selectedRef)] ? 'ready' : commentsStatus} commentCount={graph?.nodes.find((item) => item.ref === selectedRef)?.commentCount ?? 0} onOpenThread={() => { setThreadRef(selectedRef); setTab('communication'); }} />}
            </aside>
          )}
        </div>
      )}
      {tab === 'communication' && <CommunicationPanel requestId={request.id} graph={graph} selectedRef={threadRef} onSelect={setThreadRef} />}
      {tab === 'activity' && <ActivityTimeline graph={graph} executions={executions} />}
      {tab === 'service' && <RequestServiceTime requestId={request.id} taskTitle={serviceTaskTitle} />}
      {tab === 'versions' && <VersionHistory versions={requestVersions} publishedId={request.publishedVersionId} currentId={request.currentVersionId} onRestore={(versionId) => { void restoreGraphVersion(request.id, versionId).then(() => toast.success(t('requestDetail.restored'))).catch((error: unknown) => toast.error(userFacingError(error, t))); }} />}
      </div>
      <Dialog open={contentOpen} onOpenChange={(open) => { if (!contentSubmitting) setContentOpen(open); }}><DialogContent className="wl-dialog-wide"><DialogHeader><DialogTitle>{t('requestDetail.editContentTitle')}</DialogTitle><DialogDescription>{t('requestDetail.editContentDescription')}</DialogDescription></DialogHeader><form className="wl-form-stack" onSubmit={submitContent} aria-busy={contentSubmitting}><Field label={t('requestDetail.contentTitle')}><Input value={contentTitle} onChange={(event) => setContentTitle(event.target.value)} maxLength={255} required disabled={contentSubmitting} /></Field><Field label={t('requestDetail.contentDescription')}><Textarea rows={7} value={contentDescription} onChange={(event) => setContentDescription(event.target.value)} maxLength={20000} disabled={contentSubmitting} /></Field><DialogFooter><Button type="button" variant="outline" onClick={() => setContentOpen(false)} disabled={contentSubmitting}>{t('common.cancel')}</Button><Button type="submit" className="wl-primary-button" disabled={!contentTitle.trim() || contentSubmitting}><PencilLine />{t(contentSubmitting ? 'requestDetail.savingContent' : 'requestDetail.saveContent')}</Button></DialogFooter></form></DialogContent></Dialog>
    </div>
  );
}

/** Delivery-team updates for the focused task: the one thing its card on the graph can't show. Read-only. */
function TaskUpdates({ comments, commentsStatus, commentCount, onOpenThread }: {
  comments: ReturnType<typeof useWorkbench>['comments']; commentsStatus: 'loading' | 'ready' | 'error'; commentCount: number; onOpenThread: () => void;
}) {
  const { t, i18n } = useTranslation();
  const shownCommentCount = commentsStatus === 'ready' ? comments.length : commentCount;
  return (
    <section className="wl-comments wl-task-updates">
      <div className="wl-comments__heading"><span><MessageSquare />{t('requestDetail.comments')}</span><em>{shownCommentCount}</em></div>
      {comments.map((item) => <article key={item.id}><header><strong>{item.author || t('requestDetail.deliveryTeam')}</strong><time>{formatDateTime(item.createdAt, i18n.resolvedLanguage)}</time></header><p>{t(`mock.comments.${item.id}`, { defaultValue: item.content })}</p></article>)}
      {commentsStatus === 'loading' && <ThreadSkeleton messages={1} />}
      {commentsStatus === 'error' && <p className="wl-muted">{t('common.requestFailed')}</p>}
      {commentsStatus === 'ready' && comments.length === 0 && <p className="wl-muted">{t('requestDetail.noComments')}</p>}
      <button type="button" className="wl-text-link wl-task-updates__open" onClick={onOpenThread}>{t('requestDetail.openThread')}</button>
    </section>
  );
}

type RequestGraph = ReturnType<typeof useWorkbench>['graphs'][number];

/** Full communication record per task, with a reply box. Execution state stays read-only; only replies are written. */
function CommunicationPanel({ requestId, graph, selectedRef, onSelect }: { requestId: string; graph: RequestGraph | undefined; selectedRef: string; onSelect: (ref: string) => void }) {
  const { t, i18n } = useTranslation();
  const { comments, loadedCommentThreads, loadRequestComments, addNodeComment } = useWorkbench();
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [reply, setReply] = useState('');
  const [sending, setSending] = useState(false);
  const tasks = useMemo(() => graph?.nodes ?? [], [graph]);
  const activeRef = tasks.some((node) => node.ref === selectedRef) ? selectedRef : tasks[0]?.ref ?? '';
  const nodeRefs = useMemo(() => tasks.map((node) => node.ref), [tasks]);

  useEffect(() => {
    if (!nodeRefs.length) { setStatus('ready'); return; }
    let active = true;
    setStatus('loading');
    void loadRequestComments(requestId, nodeRefs)
      .then(() => { if (active) setStatus('ready'); })
      .catch(() => { if (active) setStatus('error'); });
    return () => { active = false; };
  }, [loadRequestComments, nodeRefs, requestId]);

  const threadOf = (ref: string) => comments
    .filter((item) => item.requestId === requestId && item.nodeRef === ref)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const thread = threadOf(activeRef);
  const activeTask = tasks.find((node) => node.ref === activeRef);
  const threadLoaded = loadedCommentThreads[nodeCommentCacheKey(requestId, activeRef)];
  const refresh = useDataRefresh<HTMLDivElement>(thread, `${requestId}:${activeRef}`);

  const send = (event: FormEvent) => {
    event.preventDefault();
    const content = reply.trim();
    if (!content || !activeRef || sending) return;
    setSending(true);
    void addNodeComment(requestId, activeRef, content)
      .then(() => { setReply(''); toast.success(t('requestDetail.replySent')); })
      .catch((error: unknown) => toast.error(userFacingError(error, t)))
      .finally(() => setSending(false));
  };

  if (!tasks.length) return <div className="wl-empty wl-empty--panel"><h3>{t('requestDetail.noComments')}</h3></div>;

  return (
    <div className="wl-communication">
      <nav className="wl-communication__tasks" aria-label={t('requestDetail.threadTasks')}>
        {tasks.map((node) => {
          const count = status === 'ready' ? threadOf(node.ref).length : node.commentCount;
          return (
            <button key={node.ref} type="button" className={cn(node.ref === activeRef && 'is-selected')} aria-pressed={node.ref === activeRef} onClick={() => onSelect(node.ref)}>
              <span>{t(`mock.nodes.${node.ref}.title`, { defaultValue: node.title })}</span>
              <em>{count}</em>
            </button>
          );
        })}
      </nav>
      <section className="wl-communication__thread" aria-label={activeTask ? t(`mock.nodes.${activeTask.ref}.title`, { defaultValue: activeTask.title }) : undefined}>
        <h2>{activeTask ? t(`mock.nodes.${activeTask.ref}.title`, { defaultValue: activeTask.title }) : ''}</h2>
        <div ref={refresh} className="wl-communication__messages">
          {status === 'loading' && !threadLoaded && <ThreadSkeleton />}
          {status === 'error' && <p className="wl-muted">{t('common.requestFailed')}</p>}
          {(threadLoaded || status === 'ready') && thread.length === 0 && <p className="wl-muted">{t('requestDetail.noComments')}</p>}
          {thread.map((item) => (
            <article key={item.id} className={cn(!item.developerProfileId && 'is-customer')}>
              <header><strong>{item.author || (item.developerProfileId ? t('requestDetail.deliveryTeam') : t('requestDetail.yourTeam'))}</strong><time>{formatDateTime(item.createdAt, i18n.resolvedLanguage)}</time></header>
              <p>{t(`mock.comments.${item.id}`, { defaultValue: item.content })}</p>
            </article>
          ))}
        </div>
        <form className="wl-communication__reply" onSubmit={send}>
          <Textarea rows={3} value={reply} onChange={(event) => setReply(event.target.value)} placeholder={t('requestDetail.commentPlaceholder')} maxLength={2000} aria-label={t('requestDetail.commentPlaceholder')} />
          <Button className="wl-primary-button" type="submit" disabled={!reply.trim() || sending}>{sending ? t('requestDetail.sending') : t('requestDetail.send')}</Button>
        </form>
      </section>
    </div>
  );
}

function ActivityTimeline({ graph, executions }: { graph: ReturnType<typeof useWorkbench>['graphs'][number] | undefined; executions: ReturnType<typeof useWorkbench>['executionsByRequest'][string] }) {
  const { t, i18n } = useTranslation();
  if (!graph) return <div className="wl-empty wl-empty--panel"><h3>{t('requestDetail.noActivity')}</h3></div>;
  return <div className="wl-timeline">{[...graph.nodes].reverse().map((node) => { const execution = executions.find((item) => item.nodeRef === node.ref); return <article key={node.ref}><span className="wl-timeline__dot" /><div><small>{execution ? formatDateTime(execution.updatedAt, i18n.resolvedLanguage) : t('requestDetail.waitingSync')}</small><h3>{t(`mock.nodes.${node.ref}.title`, { defaultValue: node.title })}</h3><p>{execution ? t('requestDetail.executionStatus', { status: t(`status.${execution.status}`) }) : t('requestDetail.queued')}</p></div></article>; })}</div>;
}

function VersionHistory({ versions, publishedId, currentId, onRestore }: { versions: ReturnType<typeof useWorkbench>['versions']; publishedId: string; currentId: string; onRestore: (versionId: string) => void }) {
  const { t, i18n } = useTranslation();
  return <div className="wl-version-list">{versions.map((version) => <article key={version.id}><span className="wl-version-marker" /><div><div className="wl-version-title"><strong>{t(`mock.versions.${version.id}.name`, { defaultValue: version.name || t('requestDetail.untitledVersion') })}</strong>{version.id === currentId && <em>{t('requestDetail.current')}</em>}{version.id === publishedId && <em>{t('requestDetail.published')}</em>}</div><p>{t(`mock.versions.${version.id}.description`, { defaultValue: version.description })}</p><small>{version.nodeCount === null ? formatDateTime(version.createdAt, i18n.resolvedLanguage) : t('requestDetail.versionMeta', { count: version.nodeCount, date: formatDateTime(version.createdAt, i18n.resolvedLanguage) })}</small>{version.id !== currentId && <button type="button" className="wl-version-restore" onClick={() => onRestore(version.id)}><History />{t('requestDetail.restore')}</button>}</div></article>)}</div>;
}

