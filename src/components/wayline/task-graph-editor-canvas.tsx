import '@xyflow/react/dist/style.css';
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  useReactFlow,
  useStore,
  type Edge,
  type Node,
  type NodeProps,
  type OnEdgesChange,
  type OnNodesChange,
  type ReactFlowInstance,
  type ReactFlowProps,
  type XYPosition,
} from '@xyflow/react';
import { Flag, Timer, UserRoundX, UsersRound, Zap } from 'lucide-react';
import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { objectContentUrl } from '@/lib/api/config';
import { computeTaskGraphLayout, TaskGraphRoutedEdge, type RoutedEdgeData, type TaskEdgeRoute } from '@wayline/task-graph';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Popover, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle, PopoverTrigger } from '@/components/ui/popover';
import type { DeveloperProfile, TaskExecution, TaskGraphVersionNode, TaskGraphVersionPayload } from '@/domain/workbench';
import { formatDuration } from '@/domain/workbench';
import type { TaskGraphEdgeVisualChange, TaskGraphNodeVisualChange, TaskGraphVisualChanges } from '@/domain/task-graph-approval-preview';
import { GraphSkeleton } from '@/components/wayline/skeletons';
import { readCache } from '@/lib/read-cache';
import { useWorkbench } from '@/context/workbench-context';
import { useDataRefresh } from '@/hooks/use-data-refresh';

const nodeWidth = 252;
const taskNodeHeight = 150;
const summaryNodeHeight = 116;

interface TaskGraphNodeData extends Record<string, unknown> {
  entity: TaskGraphVersionNode;
  visualChange?: TaskGraphNodeVisualChange;
}

type TaskGraphEdgeData = RoutedEdgeData & {
  ref: string;
  visualChange?: TaskGraphEdgeVisualChange;
};

export type TaskFlowNode = Node<TaskGraphNodeData, 'taskGraph'>;
export type TaskFlowEdge = Edge<TaskGraphEdgeData, 'taskGraph'>;

const runtimeContext = createContext<TaskGraphRuntime>({ executions: new Map(), developers: new Map(), sourceId: null, targetIds: new Set() });

const nodeTypes = { taskGraph: TaskGraphNodeCard };
const edgeTypes = { taskGraph: TaskGraphRoutedEdge };

export async function layoutTaskGraph(payload: TaskGraphVersionPayload, changes?: TaskGraphVisualChanges): Promise<{ nodes: TaskFlowNode[]; edges: TaskFlowEdge[] }> {
  const { positions, routes } = await computeTaskGraphLayout(
    payload.graph.nodes.map((node) => ({ ref: node.ref, type: node.type, width: nodeWidth, height: node.type === 'summary' ? summaryNodeHeight : taskNodeHeight })),
    payload.graph.edges,
  );
  return {
    nodes: payload.graph.nodes.map((entity) => flowNode(entity, positions.get(entity.ref) ?? { x: 0, y: 0 }, changes?.nodes[entity.ref])),
    edges: payload.graph.edges.map((edge) => flowEdge(edge, changes?.edges[edge.ref], routes.get(edge.ref))),
  };
}

export function flowToPayload(nodes: TaskFlowNode[], edges: TaskFlowEdge[]): TaskGraphVersionPayload {
  return {
    schema_version: 'task-graph-version/v1',
    graph: {
      nodes: nodes.map((node) => node.data.entity),
      edges: edges.map((edge) => ({ ref: edge.data?.ref ?? edge.id, source: edge.source, target: edge.target })),
    },
  };
}

export function flowNode(entity: TaskGraphVersionNode, position: { x: number; y: number }, visualChange?: TaskGraphNodeVisualChange): TaskFlowNode {
  return {
    id: entity.ref,
    type: 'taskGraph',
    position,
    width: nodeWidth,
    height: entity.type === 'summary' ? summaryNodeHeight : taskNodeHeight,
    sourcePosition: Position.Right,
    targetPosition: Position.Left,
    data: { entity, visualChange },
  };
}

/** 新任务节点以视口中心为中心放置；同一位置已有节点时沿对角线错开，避免连续添加时完全重叠。 */
export function centeredTaskPosition(center: XYPosition, nodes: TaskFlowNode[]): XYPosition {
  const position = { x: Math.round(center.x - nodeWidth / 2), y: Math.round(center.y - taskNodeHeight / 2) };
  while (nodes.some((node) => Math.abs(node.position.x - position.x) < 1 && Math.abs(node.position.y - position.y) < 1)) {
    position.x += 32;
    position.y += 32;
  }
  return position;
}

export function taskNodeStatusClass(status?: TaskExecution['status']): string {
  if (status === 'completed') return 'is-completed';
  if (status === 'designing' || status === 'implementing') return 'is-in-progress';
  return 'is-not-started';
}

export function flowEdge(edge: TaskGraphVersionPayload['graph']['edges'][number], visualChange?: TaskGraphEdgeVisualChange, route?: TaskEdgeRoute): TaskFlowEdge {
  const color = visualChange ? diffColor(visualChange.kind) : '#8796a0';
  return {
    id: edge.ref,
    source: edge.source,
    target: edge.target,
    type: 'taskGraph',
    data: { ref: edge.ref, visualChange, route },
    className: visualChange ? `wl-graph-edge--${visualChange.kind}` : undefined,
    markerEnd: { type: MarkerType.ArrowClosed, color },
    style: {
      stroke: color,
      strokeWidth: visualChange ? 2.6 : 1.6,
      strokeDasharray: visualChange?.kind === 'removed' ? '7 5' : undefined,
    },
  };
}

/** 只读画布选中节点时突出它的出边：普通连线换成强调色，差异连线保留差异色只加粗，并都叠到其他连线之上。 */
export function highlightOutgoingEdges(edges: TaskFlowEdge[], nodeId: string | null): TaskFlowEdge[] {
  if (!nodeId) return edges;
  return edges.map((edge) => {
    if (edge.source !== nodeId) return edge;
    const visualChange = edge.data?.visualChange;
    const color = visualChange ? diffColor(visualChange.kind) : '#12658a';
    return {
      ...edge,
      zIndex: 1,
      markerEnd: { type: MarkerType.ArrowClosed, color },
      style: { ...edge.style, stroke: color, strokeWidth: visualChange ? 3.4 : 2.4 },
    };
  });
}

type TaskGraphRuntime = {
  executions: ReadonlyMap<string, TaskExecution>;
  developers: ReadonlyMap<string, DeveloperProfile>;
  sourceId: string | null;
  targetIds: ReadonlySet<string>;
};

type TaskGraphFlowProps = Omit<
  ReactFlowProps<TaskFlowNode, TaskFlowEdge>,
  'className' | 'nodeTypes' | 'edgeTypes' | 'fitView' | 'fitViewOptions' | 'minZoom' | 'maxZoom' | 'nodesConnectable' | 'deleteKeyCode' | 'children'
> & {
  executions: TaskExecution[];
  developers: DeveloperProfile[];
  connectionSourceId?: string | null;
  connectableTargetIds?: ReadonlySet<string>;
  /** Guided viewing: no free pan/zoom; the view follows `focusNodeId` (null = whole graph). */
  guided?: { focusNodeId: string | null };
};

const noTargets: ReadonlySet<string> = new Set();

/** 编辑器、正式图、快照与审批预览共用的画布外壳：节点、连线、背景、控件与缩放只在这里定义，保证各处外观一致。 */
function TaskGraphFlow({ executions, developers, connectionSourceId = null, connectableTargetIds = noTargets, guided, ...flowProps }: TaskGraphFlowProps) {
  const runtime: TaskGraphRuntime = {
    executions: new Map(executions.map((item) => [item.nodeRef, item])),
    developers: new Map(developers.map((item) => [item.id, item])),
    sourceId: connectionSourceId,
    targetIds: connectableTargetIds,
  };
  return (
    <runtimeContext.Provider value={runtime}>
      <ReactFlow<TaskFlowNode, TaskFlowEdge>
        {...flowProps}
        className="wl-task-graph-flow"
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        fitView={!guided}
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.2}
        maxZoom={1.7}
        nodesConnectable={false}
        deleteKeyCode={null}
        {...(guided && guidedInteraction)}
      >
        <Background variant={BackgroundVariant.Dots} gap={24} size={1} color="#c7d5dd" />
        {guided ? <GuidedViewport focusNodeId={guided.focusNodeId} /> : <Controls showInteractive={false} />}
      </ReactFlow>
    </runtimeContext.Provider>
  );
}

/** The viewer cannot be panned or zoomed by hand; wheel and touch scroll the page instead. */
const guidedInteraction = {
  panOnDrag: false,
  panOnScroll: false,
  zoomOnScroll: false,
  zoomOnPinch: false,
  zoomOnDoubleClick: false,
  preventScrolling: false,
  autoPanOnNodeFocus: false,
} as const;

/**
 * Moves the viewport to the focused node (readable zoom) or back to the whole graph.
 * Uses setViewport/fitBounds directly: the queued `fitView` only runs once the node
 * list changes, which never happens in this read-only viewer.
 */
function GuidedViewport({ focusNodeId }: { focusNodeId: string | null }) {
  const { fitBounds, getNodes, getNodesBounds, setViewport } = useReactFlow();
  // Laid-out nodes carry fixed sizes, so `useNodesInitialized` may never flip; wait for the nodes instead.
  const nodeCount = useStore((state) => state.nodeLookup.size);
  const width = useStore((state) => state.width);
  const height = useStore((state) => state.height);
  const lastFocus = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    if (!nodeCount || !width || !height) return;
    const all = getNodesBounds(getNodes());
    if (!all.width || !all.height) return;
    // Animate only when the focus changes; a resize or first layout just snaps into place.
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const duration = lastFocus.current !== undefined && lastFocus.current !== focusNodeId && !reduced ? 450 : 0;
    lastFocus.current = focusNodeId;
    if (!focusNodeId) {
      void fitBounds(all, { padding: 0.12, duration });
      return;
    }
    const bounds = getNodesBounds([focusNodeId]);
    // Enough room around the card to see its links, but never so small the text is unreadable.
    const zoom = Math.min(1.4, Math.max(1, Math.min(width / (bounds.width * 1.8), height / (bounds.height * 1.8))));
    void setViewport({
      x: width / 2 - (bounds.x + bounds.width / 2) * zoom,
      y: height / 2 - (bounds.y + bounds.height / 2) * zoom,
      zoom,
    }, { duration });
  }, [fitBounds, focusNodeId, getNodes, getNodesBounds, height, nodeCount, setViewport, width]);

  return null;
}

export function TaskGraphEditorCanvas({
  nodes,
  edges,
  executions,
  developers,
  connectionSourceId,
  connectableTargetIds,
  editable,
  onNodesChange,
  onEdgesChange,
  onNodeClick,
  onEdgeClick,
  onPaneClick,
  onInit,
}: {
  nodes: TaskFlowNode[];
  edges: TaskFlowEdge[];
  executions: TaskExecution[];
  developers: DeveloperProfile[];
  connectionSourceId: string | null;
  connectableTargetIds: ReadonlySet<string>;
  editable: boolean;
  onNodesChange: OnNodesChange<TaskFlowNode>;
  onEdgesChange: OnEdgesChange<TaskFlowEdge>;
  onNodeClick: (nodeId: string) => void;
  onEdgeClick: (edgeId: string) => void;
  onPaneClick: () => void;
  onInit: (instance: ReactFlowInstance<TaskFlowNode, TaskFlowEdge>) => void;
}) {
  return (
    <TaskGraphFlow
      nodes={nodes}
      edges={edges}
      executions={executions}
      developers={developers}
      connectionSourceId={connectionSourceId}
      connectableTargetIds={connectableTargetIds}
      onNodesChange={onNodesChange}
      onEdgesChange={onEdgesChange}
      onNodeClick={(_, node) => onNodeClick(node.id)}
      onEdgeClick={(_, edge) => onEdgeClick(edge.id)}
      onPaneClick={onPaneClick}
      onInit={onInit}
      nodesDraggable={editable}
    />
  );
}

export function TaskGraphViewerCanvas({
  payload,
  changes,
  executions,
  developers,
  selectedNodeId,
  onNodeClick,
  guided = false,
  onPaneClick,
}: {
  payload: TaskGraphVersionPayload;
  changes?: TaskGraphVisualChanges;
  executions: TaskExecution[];
  developers: DeveloperProfile[];
  selectedNodeId: string | null;
  onNodeClick: (nodeId: string) => void;
  /** Lock the viewport and zoom to `selectedNodeId` (see `GuidedViewport`). */
  guided?: boolean;
  onPaneClick?: () => void;
}) {
  const { user, currentOrganization } = useWorkbench();
  const { t } = useTranslation();
  const cacheKey = JSON.stringify(['graph-layout', user?.id, currentOrganization?.id, payload, changes]);
  type Elements = Awaited<ReturnType<typeof layoutTaskGraph>>;
  const [elements, setElements] = useState<Elements | null>(() => readCache.read<Elements>(cacheKey).data ?? null);
  const [failed, setFailed] = useState(false);
  const refresh = useDataRefresh<HTMLDivElement>([elements, executions, developers], 'graph');

  useEffect(() => {
    let active = true;
    setFailed(false);
    const cached = readCache.read<Elements>(cacheKey).data;
    const next = cached ? Promise.resolve(cached) : readCache.fetch(cacheKey, () => layoutTaskGraph(payload, changes));
    void next.then((result) => { if (active) setElements(result); })
      .catch(() => { if (active) setFailed(true); });
    return () => { active = false; };
  }, [cacheKey, changes, payload]);

  if (!elements) return failed ? <p role="alert">{t('common.requestFailed')}</p> : <GraphSkeleton />;

  return (
    <div ref={refresh} style={{ width: '100%', height: '100%' }}>
    <TaskGraphFlow
      nodes={elements.nodes.map((node) => ({ ...node, selected: node.id === selectedNodeId }))}
      edges={highlightOutgoingEdges(elements.edges, selectedNodeId)}
      executions={executions}
      developers={developers}
      onNodeClick={(_, node) => onNodeClick(node.id)}
      onPaneClick={onPaneClick}
      nodesDraggable={false}
      edgesFocusable={false}
      guided={guided ? { focusNodeId: selectedNodeId } : undefined}
    />
    </div>
  );
}

function TaskGraphNodeCard({ data, selected }: NodeProps<TaskFlowNode>) {
  const { t } = useTranslation();
  const runtime = useContext(runtimeContext);
  const node = data.entity;
  const visualChange = data.visualChange;
  const connectionClass = runtime.sourceId
    ? node.ref === runtime.sourceId
      ? 'is-connection-source'
      : runtime.targetIds.has(node.ref)
        ? 'is-connection-target'
        : 'is-connection-blocked'
    : '';
  const diffClass = visualChange ? `is-diff-${visualChange.kind}` : '';
  if (node.type === 'summary') {
    return (
      <article className={`wl-editor-node wl-editor-node--summary ${selected ? 'is-selected' : ''} ${connectionClass} ${diffClass}`}>
        <Handle type="target" position={Position.Left} isConnectable={false} />
        <span className="wl-editor-node__code">{t('graphEditor.finalGoalLabel')}</span>
        <Flag size={18} />
        <strong className={isChanged(visualChange, 'title') ? 'is-diff-value' : ''}>{node.attributes.title}</strong>
        <small>{t('graphEditor.summaryHint')}</small>
        {visualChange && <DiffLabel kind={visualChange.kind} />}
      </article>
    );
  }
  const execution = runtime.executions.get(node.ref);
  const assignees = execution?.assigneeIds
    .map((id) => runtime.developers.get(id))
    .filter((person): person is DeveloperProfile => Boolean(person)) ?? [];
  return (
    <article className={`wl-editor-node ${selected ? 'is-selected' : ''} ${connectionClass} ${taskNodeStatusClass(execution?.status)} ${diffClass}`}>
      <Handle type="target" position={Position.Left} isConnectable={false} />
      <Handle type="source" position={Position.Right} isConnectable={false} />
      <header><span>{execution ? t(`priority.${execution.priority}`) : t('graphEditor.noRuntime')}</span><AssigneeAvatars assignees={assignees} total={execution?.assigneeIds.length ?? 0} /></header>
      <strong className={isChanged(visualChange, 'title') ? 'is-diff-value' : ''}>{node.attributes.title}</strong>
      <p className={isChanged(visualChange, 'description') ? 'is-diff-value' : ''}>{node.attributes.description}</p>
      <footer>
        <span><Zap size={11} />{execution ? t(`status.${execution.status}`) : t('graphEditor.notStarted')}</span>
        <span className={isChanged(visualChange, 'estimated_minutes') || isChanged(visualChange, 'estimate_source') ? 'is-diff-value' : ''}><Timer size={11} />{formatDuration(node.attributes.estimated_minutes, '—')}</span>
        <span title={assignees.map((person) => person?.name).join(', ')}><UsersRound size={11} />{assignees.length}</span>
      </footer>
      {visualChange && <DiffLabel kind={visualChange.kind} />}
    </article>
  );
}

function DiffLabel({ kind }: { kind: TaskGraphNodeVisualChange['kind'] }) {
  const { t } = useTranslation();
  return <span className={`wl-editor-node__diff-label wl-editor-node__diff-label--${kind}`}>{t(`review.preview.${kind}`)}</span>;
}

function isChanged(change: TaskGraphNodeVisualChange | undefined, field: TaskGraphNodeVisualChange['changedFields'][number]): boolean {
  return change?.kind === 'updated' && change.changedFields.includes(field);
}

// Keep in sync with --diff-added / --diff-removed / --primary in globals.css.
function diffColor(kind: TaskGraphNodeVisualChange['kind']): string {
  return { added: '#28704a', removed: '#a12d34', updated: '#12658a' }[kind];
}

function AssigneeAvatars({ assignees, total }: { assignees: DeveloperProfile[]; total: number }) {
  const { t } = useTranslation();
  if (total === 0) {
    return <span className="wl-node-assignee__empty" title={t('graphEditor.developerProfile.unassigned')}><UserRoundX /></span>;
  }
  const visible = assignees.slice(0, 3);
  return (
    <span className="wl-node-assignees" aria-label={t('graphEditor.developerProfile.assigneeCount', { count: total })}>
      {visible.map((developer) => <DeveloperProfilePopover key={developer.id} developer={developer} />)}
      {total > visible.length && <span className="wl-node-assignee__overflow">+{total - visible.length}</span>}
    </span>
  );
}

function DeveloperProfilePopover({ developer }: { developer: DeveloperProfile }) {
  const { t } = useTranslation();
  const bio = t(`mock.developers.${developer.id}.bio`, { defaultValue: developer.bio });
  const technologyStack = t(`mock.developers.${developer.id}.technologyStack`, { defaultValue: developer.technologyStack });
  const strengths = t(`mock.developers.${developer.id}.strengths`, { defaultValue: developer.strengths });
  const avatarUrl = objectContentUrl(developer.avatarUri);
  const avatar = (
    <Avatar size="sm" className="wl-node-assignee__avatar">
      {avatarUrl && <AvatarImage src={avatarUrl} alt="" />}
      <AvatarFallback>{developer.initials}</AvatarFallback>
    </Avatar>
  );

  return (
    <Popover>
      <PopoverTrigger
        render={<button type="button" className="wl-node-assignee__trigger nodrag nopan" aria-label={t('graphEditor.developerProfile.open', { name: developer.name })} title={t('graphEditor.developerProfile.open', { name: developer.name })} onPointerDown={(event) => event.stopPropagation()} onClick={(event) => event.stopPropagation()} />}
      >
        {avatar}
      </PopoverTrigger>
      <PopoverContent side="bottom" align="end" className="wl-developer-profile" onClick={(event) => event.stopPropagation()}>
        <PopoverHeader className="wl-developer-profile__header">
          <Avatar className="wl-developer-profile__avatar">
            {avatarUrl && <AvatarImage src={avatarUrl} alt="" />}
            <AvatarFallback>{developer.initials}</AvatarFallback>
          </Avatar>
          <span><PopoverTitle>{developer.name}</PopoverTitle><PopoverDescription>{developer.role}</PopoverDescription></span>
        </PopoverHeader>
        <p>{bio}</p>
        <dl>
          <div><dt>{t('graphEditor.developerProfile.technologyStack')}</dt><dd>{technologyStack}</dd></div>
          <div><dt>{t('graphEditor.developerProfile.strengths')}</dt><dd>{strengths}</dd></div>
        </dl>
      </PopoverContent>
    </Popover>
  );
}
