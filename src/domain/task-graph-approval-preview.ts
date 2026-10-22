import type {
  TaskGraphVersionDiff,
  TaskGraphVersionNode,
  TaskGraphVersionPayload,
} from '@/domain/workbench';

export type TaskGraphDiffKind = 'added' | 'removed' | 'updated';
export type TaskGraphNodeDiffField =
  | 'type'
  | 'title'
  | 'description'
  | 'estimated_minutes'
  | 'estimate_source';

export interface TaskGraphNodeVisualChange {
  kind: TaskGraphDiffKind;
  changedFields: TaskGraphNodeDiffField[];
  before?: TaskGraphVersionNode;
  after?: TaskGraphVersionNode;
}

export interface TaskGraphEdgeVisualChange {
  kind: TaskGraphDiffKind;
  before?: TaskGraphVersionPayload['graph']['edges'][number];
  after?: TaskGraphVersionPayload['graph']['edges'][number];
}

export interface TaskGraphVisualChanges {
  nodes: Record<string, TaskGraphNodeVisualChange>;
  edges: Record<string, TaskGraphEdgeVisualChange>;
}

export interface TaskGraphApprovalPreview {
  payload: TaskGraphVersionPayload;
  changes: TaskGraphVisualChanges;
}

const structuralFields: TaskGraphNodeDiffField[] = [
  'type',
  'title',
  'description',
  'estimated_minutes',
  'estimate_source',
];

export function buildTaskGraphApprovalPreview(
  baseline: TaskGraphVersionPayload,
  diff: TaskGraphVersionDiff,
): TaskGraphApprovalPreview {
  const nodeChanges: Record<string, TaskGraphNodeVisualChange> = {};
  const edgeChanges: Record<string, TaskGraphEdgeVisualChange> = {};
  const nodes = new Map(baseline.graph.nodes.map((node) => [node.ref, cloneNode(node)]));
  const edges = new Map(baseline.graph.edges.map((edge) => [edge.ref, { ...edge }]));

  for (const node of diff.nodes.added) {
    nodes.set(node.ref, cloneNode(node));
    nodeChanges[node.ref] = {
      kind: 'added',
      changedFields: structuralFields.filter((field) => fieldApplies(node, field)),
      after: node,
    };
  }
  for (const node of diff.nodes.removed) {
    if (!nodes.has(node.ref)) nodes.set(node.ref, cloneNode(node));
    nodeChanges[node.ref] = {
      kind: 'removed',
      changedFields: structuralFields.filter((field) => fieldApplies(node, field)),
      before: node,
    };
  }
  for (const update of diff.nodes.updated) {
    if (update.before.ref !== update.after.ref) nodes.delete(update.before.ref);
    nodes.set(update.after.ref, cloneNode(update.after));
    nodeChanges[update.after.ref] = {
      kind: 'updated',
      changedFields: changedNodeFields(update.before, update.after),
      before: update.before,
      after: update.after,
    };
  }

  for (const edge of diff.edges.added) {
    edges.set(edge.ref, { ...edge });
    edgeChanges[edge.ref] = { kind: 'added', after: edge };
  }
  for (const edge of diff.edges.removed) {
    if (!edges.has(edge.ref)) edges.set(edge.ref, { ...edge });
    edgeChanges[edge.ref] = { kind: 'removed', before: edge };
  }
  for (const update of diff.edges.updated) {
    if (update.before.ref !== update.after.ref) edges.delete(update.before.ref);
    edges.set(update.after.ref, { ...update.after });
    edgeChanges[update.after.ref] = { kind: 'updated', before: update.before, after: update.after };
  }

  return {
    payload: {
      schema_version: 'task-graph-version/v1',
      graph: { nodes: [...nodes.values()], edges: [...edges.values()] },
    },
    changes: { nodes: nodeChanges, edges: edgeChanges },
  };
}

function changedNodeFields(before: TaskGraphVersionNode, after: TaskGraphVersionNode): TaskGraphNodeDiffField[] {
  return structuralFields.filter((field) => fieldValue(before, field) !== fieldValue(after, field));
}

function fieldApplies(node: TaskGraphVersionNode, field: TaskGraphNodeDiffField): boolean {
  return field === 'type' || field === 'title' || node.type === 'task';
}

export function taskGraphNodeDiffValue(node: TaskGraphVersionNode, field: TaskGraphNodeDiffField): unknown {
  return fieldValue(node, field);
}

function fieldValue(node: TaskGraphVersionNode, field: TaskGraphNodeDiffField): unknown {
  if (field === 'type') return node.type;
  if (field === 'title') return node.attributes.title;
  if (node.type === 'summary') return undefined;
  if (field === 'description') return node.attributes.description;
  if (field === 'estimated_minutes') return node.attributes.estimated_minutes;
  return node.attributes.estimate_source;
}

function cloneNode(node: TaskGraphVersionNode): TaskGraphVersionNode {
  return { ...node, attributes: { ...node.attributes } } as TaskGraphVersionNode;
}
