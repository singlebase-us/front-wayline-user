import { useEdgesState, useNodesState, type ReactFlowInstance } from '@xyflow/react';
import {
  ArrowLeft,
  Focus,
  GitBranch,
  LayoutTemplate,
  LockKeyhole,
  Maximize2,
  Minimize2,
  Plus,
  Save,
  Send,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate, useParams } from 'react-router';
import { toast } from 'sonner';
import {
  TaskGraphEditorCanvas,
  flowEdge,
  flowNode,
  flowToPayload,
  independentTaskPosition,
  layoutTaskGraph,
  type TaskFlowEdge,
  type TaskFlowNode,
} from '@/components/wayline/task-graph-editor-canvas';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useWorkbench } from '@/context/workbench-context';
import {
  canonicalizeTaskGraph,
  createGraphEdge,
  createTaskNode,
  emptyTaskGraphPayload,
  validateTaskGraph,
  validateTaskGraphConnection,
  type GraphValidation,
} from '@/domain/task-graph';
import { formatDateTime, formatDuration, type TaskGraphVersionNode } from '@/domain/workbench';
import { userFacingError } from '@/lib/api/user-facing-error';
import { ApiError } from '@/lib/api/errors';

export default function TaskGraphEditorPage() {
  const { t, i18n } = useTranslation();
  const { requestId = '' } = useParams();
  const navigate = useNavigate();
  const {
    requests,
    versions,
    executions,
    developers,
    changes,
    loadRequestDetails,
    acquireGraphLease,
    renewGraphLease,
    releaseGraphLease,
    saveGraphVersion,
    submitGraphVersion,
  } = useWorkbench();
  const request = requests.find((item) => item.id === requestId);
  const currentVersion = versions.find((item) => item.id === request?.currentVersionId);
  const publishedVersion = versions.find((item) => item.id === request?.publishedVersionId);
  const [nodes, setNodes, onNodesChange] = useNodesState<TaskFlowNode>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<TaskFlowEdge>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState<string | null>(null);
  const [connectionSourceId, setConnectionSourceId] = useState<string | null>(null);
  const [versionName, setVersionName] = useState('');
  const [versionDescription, setVersionDescription] = useState('');
  const [baseline, setBaseline] = useState('');
  const [baseVersionId, setBaseVersionId] = useState('');
  const [immersive, setImmersive] = useState(false);
  const [leaseMode, setLeaseMode] = useState<'edit' | 'view'>('view');
  const [leaseExpiresAt, setLeaseExpiresAt] = useState(() => Date.now() + 60_000);
  const [loading, setLoading] = useState(true);
  const installedVersionId = useRef<string | null>(null);
  const flow = useRef<ReactFlowInstance<TaskFlowNode, TaskFlowEdge> | null>(null);
  const leaseToken = useRef<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    void loadRequestDetails(requestId)
      .catch((error: unknown) => {
        if (active) toast.error(userFacingError(error, t));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [loadRequestDetails, requestId, t]);

  const install = useCallback(async (versionId: string, payload = emptyTaskGraphPayload()) => {
    const canonical = canonicalizeTaskGraph(payload);
    const elements = await layoutTaskGraph(canonical);
    setNodes(elements.nodes);
    setEdges(elements.edges);
    setBaseline(JSON.stringify(canonical));
    setBaseVersionId(versionId);
    installedVersionId.current = versionId;
    setSelectedNodeId(null);
    setSelectedEdgeId(null);
    requestAnimationFrame(() => void flow.current?.fitView({ padding: 0.2, duration: 300 }));
  }, [setEdges, setNodes]);

  useEffect(() => {
    if (!request || installedVersionId.current === request.currentVersionId) return;
    void install(request.currentVersionId, currentVersion?.versionPayload);
  }, [currentVersion, install, request]);

  useEffect(() => {
    let active = true;
    let renewalTimer: number | undefined;

    const renew = async () => {
      const token = leaseToken.current;
      if (!token) return;
      try {
        const lease = await renewGraphLease(requestId, token);
        if (!active) return;
        setLeaseExpiresAt(new Date(lease.expires_at).getTime());
        setLeaseMode('edit');
      } catch {
        if (!active) return;
        leaseToken.current = null;
        setLeaseMode('view');
      }
    };

    const acquisitionTimer = window.setTimeout(() => {
      void acquireGraphLease(requestId)
        .then((lease) => {
          if (!active) {
            void releaseGraphLease(requestId, lease.lease_token).catch(() => undefined);
            return;
          }
          leaseToken.current = lease.lease_token;
          setLeaseExpiresAt(new Date(lease.expires_at).getTime());
          setLeaseMode('edit');
          renewalTimer = window.setInterval(() => void renew(), 30_000);
        })
        .catch((error: unknown) => {
          if (!active) return;
          setLeaseMode('view');
          toast.error(error instanceof ApiError && error.status === 404
            ? t('graphEditor.editUnavailable')
            : userFacingError(error, t));
        });
    }, 0);

    return () => {
      active = false;
      window.clearTimeout(acquisitionTimer);
      if (renewalTimer !== undefined) window.clearInterval(renewalTimer);
      const token = leaseToken.current;
      leaseToken.current = null;
      if (token) void releaseGraphLease(requestId, token).catch(() => undefined);
    };
  }, [acquireGraphLease, releaseGraphLease, renewGraphLease, requestId, t]);

  useEffect(() => {
    if (!connectionSourceId) return;
    const cancel = (event: KeyboardEvent) => event.key === 'Escape' && setConnectionSourceId(null);
    window.addEventListener('keydown', cancel);
    return () => window.removeEventListener('keydown', cancel);
  }, [connectionSourceId]);

  const payload = useMemo(() => canonicalizeTaskGraph(flowToPayload(nodes, edges)), [edges, nodes]);
  const dirty = JSON.stringify(payload) !== baseline;
  const selectedNode = nodes.find((node) => node.id === selectedNodeId) ?? null;
  const selectedEdge = edges.find((edge) => edge.id === selectedEdgeId) ?? null;
  const selectedEdgeSource = nodes.find((node) => node.id === selectedEdge?.source);
  const selectedEdgeTarget = nodes.find((node) => node.id === selectedEdge?.target);
  const selectedExecution = executions.find((item) => item.nodeRef === selectedNodeId);
  const assignees = developers.filter((item) => selectedExecution?.assigneeIds.includes(item.id));
  const activeChange = changes.find((item) => item.requestId === requestId && (item.status === 'waiting_review' || item.status === 'changes_requested'));
  const candidateVersion = versions.find((item) => item.id === activeChange?.candidateVersionId);
  const connectableTargetIds = useMemo(() => {
    if (!connectionSourceId) return new Set<string>();
    return new Set(payload.graph.nodes.filter((node) => validateTaskGraphConnection(payload, connectionSourceId, node.ref).valid).map((node) => node.ref));
  }, [connectionSourceId, payload]);

  if (!request) return loading
    ? <div className="wl-centered-page"><div className="wl-loader" /><p>{t('common.loading')}</p></div>
    : <NotFound />;

  const updateSelectedNode = (updater: (node: TaskGraphVersionNode) => TaskGraphVersionNode) => {
    if (!selectedNodeId || leaseMode !== 'edit') return;
    setNodes((items) => items.map((node) => node.id === selectedNodeId ? {
      ...node,
      data: { entity: updater(node.data.entity) },
    } : node));
  };

  const addTask = () => {
    if (leaseMode !== 'edit') return;
    const entity = createTaskNode();
    setNodes((items) => [...items, flowNode(entity, independentTaskPosition(items))]);
    setSelectedNodeId(entity.ref);
    setSelectedEdgeId(null);
  };

  const deleteSelection = () => {
    if (leaseMode !== 'edit') return;
    if (selectedEdge) {
      setEdges((items) => items.filter((edge) => edge.id !== selectedEdge.id));
      setSelectedEdgeId(null);
      return;
    }
    if (!selectedNode || selectedNode.data.entity.type === 'summary') return;
    setNodes((items) => items.filter((node) => node.id !== selectedNode.id));
    setEdges((items) => items.filter((edge) => edge.source !== selectedNode.id && edge.target !== selectedNode.id));
    setSelectedNodeId(null);
  };

  const selectNode = (nodeId: string) => {
    if (connectionSourceId) {
      if (leaseMode !== 'edit') return;
      const result = validateTaskGraphConnection(payload, connectionSourceId, nodeId);
      if (!result.valid) {
        toast.error(validationMessage(result, t));
        return;
      }
      const edge = createGraphEdge(connectionSourceId, nodeId);
      setEdges((items) => [...items, flowEdge(edge)]);
      setConnectionSourceId(null);
      setSelectedNodeId(nodeId);
      return;
    }
    setSelectedNodeId(nodeId);
    setSelectedEdgeId(null);
  };

  const autoLayout = async () => {
    const next = await layoutTaskGraph(payload);
    setNodes(next.nodes);
    setEdges(next.edges);
    requestAnimationFrame(() => void flow.current?.fitView({ padding: 0.2, duration: 300 }));
  };

  const save = async () => {
    if (leaseMode !== 'edit') {
      toast.error(t('graphEditor.leaseOccupied'));
      return null;
    }
    const token = leaseToken.current;
    if (!token) {
      toast.error(t('graphEditor.leaseOccupied'));
      return null;
    }
    try {
      const version = await saveGraphVersion(request.id, baseVersionId, token, payload, versionName, versionDescription);
      setBaseline(JSON.stringify(canonicalizeTaskGraph(version.versionPayload)));
      setBaseVersionId(version.id);
      installedVersionId.current = version.id;
      setVersionName('');
      setVersionDescription('');
      toast.success(t('graphEditor.saved'));
      return version;
    } catch (error) {
      toast.error(userFacingError(error, t));
      return null;
    }
  };

  const submit = async () => {
    if (leaseMode !== 'edit') {
      toast.error(t('graphEditor.leaseOccupied'));
      return;
    }
    const submissionValidation = validateTaskGraph(payload);
    if (!submissionValidation.valid) {
      toast.error(validationMessage(submissionValidation, t));
      return;
    }
    const version = dirty || versionName.trim() || versionDescription.trim()
      ? await save()
      : versions.find((item) => item.id === baseVersionId);
    if (!version) return;
    try {
      const change = await submitGraphVersion(request.id, version.id);
      toast.success(t('graphEditor.submitted'));
      void navigate(`/requests/${request.id}/reviews/${change.id}`);
    } catch (error) {
      toast.error(userFacingError(error, t));
    }
  };

  return (
    <div className={`wl-editor-page ${immersive ? 'is-immersive' : ''}`}>
      <header className="wl-editor-header">
        <div>
          <Link to={`/requests/${request.id}`} className="wl-back-link"><ArrowLeft />{t('graphEditor.back')}</Link>
          <div className="wl-eyebrow">{t('requestDetail.reference', { id: request.id.slice(-8).toUpperCase() })}</div>
          <h1>{t('graphEditor.title')}</h1>
          <p>{t('graphEditor.description')}</p>
        </div>
        <div className="wl-editor-header__status"><div><span>{t('graphEditor.current')} · {currentVersion?.name || t('requestDetail.untitledVersion')}</span><span>{t('graphEditor.published')} · {publishedVersion?.name || t('requestDetail.untitledVersion')}</span>{activeChange && <span>{t('graphEditor.candidate')} · {candidateVersion?.name || t('requestDetail.untitledVersion')}</span>}<strong>{t('graphEditor.validateOnSubmit')}</strong>{dirty && <em>{t('graphEditor.unsaved')}</em>}</div><div className={`wl-editor-lease ${leaseMode === 'view' ? 'is-occupied' : ''}`}><LockKeyhole /><span><strong>{t(leaseMode === 'edit' ? 'graphEditor.leaseActive' : 'graphEditor.readOnlyLease')}</strong><small>{t(leaseMode === 'edit' ? 'graphEditor.leaseRenewed' : 'graphEditor.leaseRetry', { time: new Date(leaseExpiresAt).toLocaleTimeString(i18n.resolvedLanguage, { hour: '2-digit', minute: '2-digit' }) })}</small></span></div></div>
      </header>

      <div className="wl-editor-toolbar" aria-label={t('graphEditor.toolbar')}>
        <div>
          <Button type="button" variant="outline" disabled={leaseMode !== 'edit'} onClick={addTask} title={t('graphEditor.addTaskHint')}><Plus />{t('graphEditor.addTask')}</Button>
          <Button type="button" variant="outline" disabled={leaseMode !== 'edit' || !selectedNode || selectedNode.data.entity.type === 'summary'} onClick={() => setConnectionSourceId(connectionSourceId ? null : (selectedNode?.id ?? null))}><GitBranch />{connectionSourceId ? t('graphEditor.cancelConnect') : t('graphEditor.connect')}</Button>
          <Button type="button" variant="outline" onClick={() => void autoLayout()}><LayoutTemplate />{t('graphEditor.autoLayout')}</Button>
          <Button type="button" variant="outline" onClick={() => void flow.current?.fitView({ padding: 0.2, duration: 300 })}><Focus />{t('graphEditor.fit')}</Button>
          <Button type="button" variant="outline" onClick={() => setImmersive((value) => !value)}>{immersive ? <Minimize2 /> : <Maximize2 />}{t('graphEditor.immersive')}</Button>
        </div>
        <div>
          <Button type="button" variant="outline" disabled={leaseMode !== 'edit' || (!dirty && !versionName.trim() && !versionDescription.trim())} onClick={() => void save()}><Save />{t('graphEditor.save')}</Button>
          <Button type="button" className="wl-primary-button" disabled={leaseMode !== 'edit'} onClick={() => void submit()}><Send />{t('graphEditor.submit')}</Button>
        </div>
      </div>

      {connectionSourceId && <div className="wl-editor-notice">{t('graphEditor.connectionNotice')} <button type="button" onClick={() => setConnectionSourceId(null)}>{t('common.cancel')}</button></div>}
      <div className="wl-editor-workspace">
        <section className="wl-editor-canvas" aria-label={t('graphEditor.canvas')}>
          <TaskGraphEditorCanvas
            nodes={nodes}
            edges={edges}
            executions={executions}
            developers={developers}
            connectionSourceId={connectionSourceId}
            connectableTargetIds={connectableTargetIds}
            editable={leaseMode === 'edit'}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onNodeClick={selectNode}
            onEdgeClick={(edgeId) => { setSelectedEdgeId(edgeId); setSelectedNodeId(null); }}
            onPaneClick={() => { setSelectedNodeId(null); setSelectedEdgeId(null); }}
            onInit={(instance) => { flow.current = instance; }}
          />
        </section>

        <aside className="wl-editor-inspector">
          {selectedNode ? (
            <>
              <div className="wl-eyebrow">{t('graphEditor.nodeLabel')}</div>
              <h2>{selectedNode.data.entity.type === 'summary' ? t('graphEditor.summary') : t('graphEditor.task')}</h2>
              <label className="wl-field"><span>{t('graphEditor.fields.title')}</span><Input disabled={leaseMode !== 'edit'} value={selectedNode.data.entity.attributes.title} maxLength={255} onChange={(event) => updateSelectedNode((node) => ({ ...node, attributes: { ...node.attributes, title: event.target.value } }) as TaskGraphVersionNode)} /></label>
              {selectedNode.data.entity.type === 'task' && <TaskFields node={selectedNode.data.entity} editable={leaseMode === 'edit'} update={updateSelectedNode} />}
              {selectedNode.data.entity.type === 'task' && <section className="wl-editor-runtime"><header><span>{t('graphEditor.execution')}</span><em>{t('graphEditor.readOnly')}</em></header><dl><div><dt>{t('requestDetail.status')}</dt><dd>{selectedExecution ? t(`status.${selectedExecution.status}`) : '—'}</dd></div><div><dt>{t('requestDetail.priority')}</dt><dd>{selectedExecution ? t(`priority.${selectedExecution.priority}`) : '—'}</dd></div><div><dt>{t('requestDetail.plannedStart')}</dt><dd>{selectedExecution?.plannedStartAt ? formatDateTime(selectedExecution.plannedStartAt, i18n.resolvedLanguage) : '—'}</dd></div><div><dt>{t('requestDetail.assignees')}</dt><dd>{assignees.map((person) => person.name).join(', ') || '—'}</dd></div></dl><p>{t('graphEditor.executionHelp')}</p></section>}
              {selectedNode.data.entity.type !== 'summary' && <Button type="button" variant="outline" className="wl-editor-delete" disabled={leaseMode !== 'edit'} onClick={deleteSelection}><Trash2 />{t('graphEditor.deleteNode')}</Button>}
            </>
          ) : selectedEdge ? (
            <><div className="wl-eyebrow">{t('graphEditor.dependencyLabel')}</div><h2>{t('graphEditor.dependency')}</h2><p className="wl-muted">{selectedEdgeSource?.data.entity.attributes.title || t('graphEditor.task')} → {selectedEdgeTarget?.data.entity.attributes.title || t('graphEditor.task')}</p><Button type="button" variant="outline" className="wl-editor-delete" disabled={leaseMode !== 'edit'} onClick={deleteSelection}><Trash2 />{t('graphEditor.deleteEdge')}</Button></>
          ) : (
            <div className="wl-editor-empty-inspector"><GitBranch /><h2>{t('graphEditor.selectTitle')}</h2><p>{t('graphEditor.selectDescription')}</p></div>
          )}
          <section className="wl-editor-version-fields"><h3>{t('graphEditor.versionDetails')}</h3><label className="wl-field"><span>{t('graphEditor.fields.versionName')}</span><Input disabled={leaseMode !== 'edit'} value={versionName} maxLength={255} onChange={(event) => setVersionName(event.target.value)} placeholder={t('graphEditor.fields.versionNamePlaceholder')} /></label><label className="wl-field"><span>{t('graphEditor.fields.versionDescription')}</span><Textarea disabled={leaseMode !== 'edit'} rows={3} value={versionDescription} maxLength={20000} onChange={(event) => setVersionDescription(event.target.value)} /></label></section>
        </aside>
      </div>
    </div>
  );
}

function TaskFields({ node, editable, update }: { node: Extract<TaskGraphVersionNode, { type: 'task' }>; editable: boolean; update: (updater: (node: TaskGraphVersionNode) => TaskGraphVersionNode) => void }) {
  const { t } = useTranslation();
  const patchAttributes = (attributes: Partial<typeof node.attributes>) => update((current) => current.type === 'task' ? { ...current, attributes: { ...current.attributes, ...attributes } } : current);
  return <>
    <label className="wl-field"><span>{t('graphEditor.fields.description')}</span><Textarea disabled={!editable} rows={5} value={node.attributes.description} maxLength={20000} onChange={(event) => patchAttributes({ description: event.target.value })} /></label>
    <label className="wl-field"><span>{t('graphEditor.fields.estimate')}</span><Input disabled={!editable} type="number" min="0" max="2147483647" step="1" value={node.attributes.estimated_minutes ?? ''} onChange={(event) => patchAttributes({ estimated_minutes: event.target.value ? Number(event.target.value) : null, estimate_source: event.target.value ? 'manual' : null })} /></label>
    <div className="wl-field"><span>{t('graphEditor.fields.estimateSource')}</span><div className="wl-editor-readonly-value">{node.attributes.estimate_source ? t(`estimate.${node.attributes.estimate_source}`) : '—'}</div></div>
    <small className="wl-muted">{t('graphEditor.estimatePreview', { duration: formatDuration(node.attributes.estimated_minutes) })}</small>
  </>;
}

function validationMessage(validation: GraphValidation, t: ReturnType<typeof useTranslation>['t']): string {
  return validation.code ? t(`graphEditor.validation.${validation.code}`, { title: validation.nodeTitle ?? '' }) : '';
}

function NotFound() {
  const { t } = useTranslation();
  return <div className="wl-empty wl-empty--panel"><span>{t('graphEditor.notFoundLabel')}</span><h2>{t('requestDetail.notFound')}</h2><Link to="/requests">{t('requestDetail.backToList')}</Link></div>;
}
