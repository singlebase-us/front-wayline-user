import '@xyflow/react/dist/style.css';
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
  type OnEdgesChange,
  type OnNodesChange,
  type ReactFlowInstance,
} from '@xyflow/react';
import ELK from 'elkjs/lib/elk.bundled.js';
import type { ElkNode } from 'elkjs/lib/elk-api';
import { Flag, Timer, UserRoundX, UsersRound, Zap } from 'lucide-react';
import { createContext, useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { objectContentUrl } from '@/lib/api/config';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Popover, PopoverContent, PopoverDescription, PopoverHeader, PopoverTitle, PopoverTrigger } from '@/components/ui/popover';
import type { DeveloperProfile, TaskExecution, TaskGraphVersionNode, TaskGraphVersionPayload } from '@/domain/workbench';
import { formatDuration } from '@/domain/workbench';

const nodeWidth = 252;
const taskNodeHeight = 150;
const summaryNodeHeight = 116;
const elk = new ELK();

interface TaskGraphNodeData extends Record<string, unknown> {
  entity: TaskGraphVersionNode;
}

interface TaskGraphEdgeData extends Record<string, unknown> {
  ref: string;
}

export type TaskFlowNode = Node<TaskGraphNodeData, 'taskGraph'>;
export type TaskFlowEdge = Edge<TaskGraphEdgeData>;

const runtimeContext = createContext<{
  executions: ReadonlyMap<string, TaskExecution>;
  developers: ReadonlyMap<string, DeveloperProfile>;
  sourceId: string | null;
  targetIds: ReadonlySet<string>;
}>({ executions: new Map(), developers: new Map(), sourceId: null, targetIds: new Set() });

const nodeTypes = { taskGraph: TaskGraphNodeCard };

export async function layoutTaskGraph(payload: TaskGraphVersionPayload): Promise<{ nodes: TaskFlowNode[]; edges: TaskFlowEdge[] }> {
  const layout = await elk.layout({
    id: 'task-graph',
    layoutOptions: {
      'elk.algorithm': 'layered',
      'elk.direction': 'RIGHT',
      'elk.edgeRouting': 'ORTHOGONAL',
      'elk.spacing.nodeNode': '44',
      'elk.layered.spacing.nodeNodeBetweenLayers': '108',
      'elk.padding': '[top=36,left=36,bottom=36,right=36]',
    },
    children: payload.graph.nodes.map((node) => ({
      id: node.ref,
      width: nodeWidth,
      height: node.type === 'summary' ? summaryNodeHeight : taskNodeHeight,
    })),
    edges: payload.graph.edges.map((edge) => ({ id: edge.ref, sources: [edge.source], targets: [edge.target] })),
  } satisfies ElkNode);
  const positions = new Map((layout.children ?? []).map((node) => [node.id, { x: node.x ?? 0, y: node.y ?? 0 }]));
  return {
    nodes: payload.graph.nodes.map((entity) => flowNode(entity, positions.get(entity.ref) ?? { x: 0, y: 0 })),
    edges: payload.graph.edges.map(flowEdge),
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

export function flowNode(entity: TaskGraphVersionNode, position: { x: number; y: number }): TaskFlowNode {
  return {
    id: entity.ref,
    type: 'taskGraph',
    position,
    width: nodeWidth,
    height: entity.type === 'summary' ? summaryNodeHeight : taskNodeHeight,
    sourcePosition: Position.Right,
    targetPosition: Position.Left,
    data: { entity },
  };
}

export function independentTaskPosition(nodes: TaskFlowNode[]): { x: number; y: number } {
  const taskNodes = nodes.filter((node) => node.data.entity.type === 'task');
  const summary = nodes.find((node) => node.data.entity.type === 'summary');
  if (taskNodes.length === 0) {
    return {
      x: (summary?.position.x ?? 360) - nodeWidth - 108,
      y: summary?.position.y ?? 36,
    };
  }
  return {
    x: Math.min(...taskNodes.map((node) => node.position.x)),
    y: Math.max(...taskNodes.map((node) => node.position.y + (node.height ?? taskNodeHeight))) + 44,
  };
}

export function flowEdge(edge: TaskGraphVersionPayload['graph']['edges'][number]): TaskFlowEdge {
  return {
    id: edge.ref,
    source: edge.source,
    target: edge.target,
    type: 'smoothstep',
    data: { ref: edge.ref },
    markerEnd: { type: MarkerType.ArrowClosed, color: '#b4b4b4' },
    style: { stroke: '#7e7e7e', strokeWidth: 1.6 },
  };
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
  const runtime = {
    executions: new Map(executions.map((item) => [item.nodeRef, item])),
    developers: new Map(developers.map((item) => [item.id, item])),
    sourceId: connectionSourceId,
    targetIds: connectableTargetIds,
  };
  return (
    <runtimeContext.Provider value={runtime}>
      <ReactFlow<TaskFlowNode, TaskFlowEdge>
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onNodeClick={(_, node) => onNodeClick(node.id)}
        onEdgeClick={(_, edge) => onEdgeClick(edge.id)}
        onPaneClick={onPaneClick}
        onInit={onInit}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.2}
        maxZoom={1.7}
        nodesConnectable={false}
        nodesDraggable={editable}
        deleteKeyCode={null}
      >
        <Background variant={BackgroundVariant.Lines} gap={28} size={1} color="#202020" />
        <Controls showInteractive={false} />
      </ReactFlow>
    </runtimeContext.Provider>
  );
}

export function TaskGraphViewerCanvas({
  payload,
  executions,
  developers,
  selectedNodeId,
  onNodeClick,
}: {
  payload: TaskGraphVersionPayload;
  executions: TaskExecution[];
  developers: DeveloperProfile[];
  selectedNodeId: string | null;
  onNodeClick: (nodeId: string) => void;
}) {
  const { t } = useTranslation();
  const [elements, setElements] = useState<{ nodes: TaskFlowNode[]; edges: TaskFlowEdge[] } | null>(null);

  useEffect(() => {
    let active = true;
    setElements(null);
    void layoutTaskGraph(payload).then((next) => {
      if (active) setElements(next);
    });
    return () => { active = false; };
  }, [payload]);

  if (!elements) return <div className="wl-graph-flow-loading">{t('requestDetail.graphLoading')}</div>;

  const runtime = {
    executions: new Map(executions.map((item) => [item.nodeRef, item])),
    developers: new Map(developers.map((item) => [item.id, item])),
    sourceId: null,
    targetIds: new Set<string>(),
  };
  const displayedNodes = elements.nodes.map((node) => ({ ...node, selected: node.id === selectedNodeId }));

  return (
    <runtimeContext.Provider value={runtime}>
      <ReactFlow<TaskFlowNode, TaskFlowEdge>
        nodes={displayedNodes}
        edges={elements.edges}
        nodeTypes={nodeTypes}
        onNodeClick={(_, node) => onNodeClick(node.id)}
        fitView
        fitViewOptions={{ padding: 0.2 }}
        minZoom={0.2}
        maxZoom={1.7}
        nodesConnectable={false}
        nodesDraggable={false}
        edgesFocusable={false}
        deleteKeyCode={null}
      >
        <Background variant={BackgroundVariant.Lines} gap={28} size={1} color="#202020" />
        <Controls showInteractive={false} />
      </ReactFlow>
    </runtimeContext.Provider>
  );
}

function TaskGraphNodeCard({ data, selected }: NodeProps<TaskFlowNode>) {
  const { t } = useTranslation();
  const runtime = useContext(runtimeContext);
  const node = data.entity;
  const connectionClass = runtime.sourceId
    ? node.ref === runtime.sourceId
      ? 'is-connection-source'
      : runtime.targetIds.has(node.ref)
        ? 'is-connection-target'
        : 'is-connection-blocked'
    : '';
  if (node.type === 'summary') {
    return (
      <article className={`wl-editor-node wl-editor-node--summary ${selected ? 'is-selected' : ''} ${connectionClass}`}>
        <Handle type="target" position={Position.Left} isConnectable={false} />
        <span className="wl-editor-node__code">{t('graphEditor.finalGoalLabel')}</span>
        <Flag size={18} />
        <strong>{node.attributes.title}</strong>
        <small>{t('graphEditor.summaryHint')}</small>
      </article>
    );
  }
  const execution = runtime.executions.get(node.ref);
  const assignees = execution?.assigneeIds
    .map((id) => runtime.developers.get(id))
    .filter((person): person is DeveloperProfile => Boolean(person)) ?? [];
  return (
    <article className={`wl-editor-node ${selected ? 'is-selected' : ''} ${connectionClass}`}>
      <Handle type="target" position={Position.Left} isConnectable={false} />
      <Handle type="source" position={Position.Right} isConnectable={false} />
      <header><span>{execution ? t(`priority.${execution.priority}`) : t('graphEditor.noRuntime')}</span><AssigneeAvatars assignees={assignees} total={execution?.assigneeIds.length ?? 0} /></header>
      <strong>{node.attributes.title}</strong>
      <p>{node.attributes.description}</p>
      <footer>
        <span><Zap size={11} />{execution ? t(`status.${execution.status}`) : t('graphEditor.notStarted')}</span>
        <span><Timer size={11} />{formatDuration(node.attributes.estimated_minutes, '—')}</span>
        <span title={assignees.map((person) => person?.name).join(', ')}><UsersRound size={11} />{assignees.length}</span>
      </footer>
    </article>
  );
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
