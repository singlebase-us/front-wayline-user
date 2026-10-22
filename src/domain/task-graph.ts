import type { TaskGraphVersionNode, TaskGraphVersionPayload } from '@/domain/workbench';

export type GraphValidationCode =
  | 'summaryCount'
  | 'titleRequired'
  | 'descriptionRequired'
  | 'estimatePair'
  | 'missingNode'
  | 'selfConnection'
  | 'duplicateConnection'
  | 'summaryOutgoing'
  | 'taskWithoutPath'
  | 'cycle';

export interface GraphValidation {
  valid: boolean;
  code?: GraphValidationCode;
  nodeTitle?: string;
}

export function createTaskNode(existingRefs: Iterable<string> = []): TaskGraphVersionNode {
  return {
    ref: compactRef('task', existingRefs),
    type: 'task',
    attributes: {
      title: 'New task',
      description: 'Describe the expected outcome.',
      estimated_minutes: null,
      estimate_source: null,
    },
  };
}

export function createSummaryNode(existingRefs: Iterable<string> = []): TaskGraphVersionNode {
  return {
    ref: summaryRef(existingRefs),
    type: 'summary',
    attributes: { title: 'Final objective' },
  };
}

export function createGraphEdge(source: string, target: string, existingRefs: Iterable<string> = []) {
  return { ref: compactRef('dependency', existingRefs), source, target };
}

export function emptyTaskGraphPayload(): TaskGraphVersionPayload {
  return {
    schema_version: 'task-graph-version/v1',
    graph: { nodes: [createSummaryNode()], edges: [] },
  };
}

export function cloneTaskGraphPayload(payload: TaskGraphVersionPayload): TaskGraphVersionPayload {
  return {
    schema_version: 'task-graph-version/v1',
    graph: {
      nodes: payload.graph.nodes.map((node) => ({
        ...node,
        attributes: { ...node.attributes },
      })) as TaskGraphVersionNode[],
      edges: payload.graph.edges.map((edge) => ({ ...edge })),
    },
  };
}

export function prepareWorkingTaskGraph(payload: TaskGraphVersionPayload): TaskGraphVersionPayload {
  const working = cloneTaskGraphPayload(payload);
  if (!working.graph.nodes.some((node) => node.type === 'summary')) {
    working.graph.nodes.push(createSummaryNode(working.graph.nodes.map((node) => node.ref)));
  }
  return working;
}

export function canonicalizeTaskGraph(payload: TaskGraphVersionPayload): TaskGraphVersionPayload {
  const clone = cloneTaskGraphPayload(payload);
  clone.graph.nodes.sort((left, right) => left.ref.localeCompare(right.ref));
  clone.graph.edges.sort((left, right) => left.ref.localeCompare(right.ref));
  return clone;
}

export function validateTaskGraph(payload: TaskGraphVersionPayload): GraphValidation {
  const { nodes, edges } = payload.graph;
  const summaries = nodes.filter((node) => node.type === 'summary');
  if (summaries.length !== 1) return invalid('summaryCount');
  const summary = summaries[0];
  if (!summary) return invalid('summaryCount');

  for (const node of nodes) {
    if (!node.attributes.title.trim()) return invalid('titleRequired', node.attributes.title);
    if (node.type === 'task' && !node.attributes.description.trim()) {
      return invalid('descriptionRequired', node.attributes.title);
    }
    if (node.type === 'task' && ((node.attributes.estimated_minutes === null) !== (node.attributes.estimate_source === null))) {
      return invalid('estimatePair', node.attributes.title);
    }
  }

  const nodeByRef = new Map(nodes.map((node) => [node.ref, node]));
  const adjacency = new Map(nodes.map((node) => [node.ref, [] as string[]]));
  const reverse = new Map(nodes.map((node) => [node.ref, [] as string[]]));
  const pairs = new Set<string>();
  for (const edge of edges) {
    if (!nodeByRef.has(edge.source) || !nodeByRef.has(edge.target)) return invalid('missingNode');
    if (edge.source === edge.target) return invalid('selfConnection');
    const pair = `${edge.source}\0${edge.target}`;
    if (pairs.has(pair)) return invalid('duplicateConnection');
    pairs.add(pair);
    adjacency.get(edge.source)?.push(edge.target);
    reverse.get(edge.target)?.push(edge.source);
  }
  if ((adjacency.get(summary.ref)?.length ?? 0) > 0) return invalid('summaryOutgoing');
  if (nodes.some((node) => node.type === 'task' && adjacency.get(node.ref)?.length === 0)) {
    return invalid('taskWithoutPath');
  }

  const indegrees = new Map(nodes.map((node) => [node.ref, 0]));
  for (const targets of adjacency.values()) {
    for (const target of targets) indegrees.set(target, (indegrees.get(target) ?? 0) + 1);
  }
  const queue = [...indegrees].filter(([, degree]) => degree === 0).map(([ref]) => ref);
  let visited = 0;
  while (queue.length) {
    const ref = queue.shift();
    if (!ref) continue;
    visited += 1;
    for (const target of adjacency.get(ref) ?? []) {
      const degree = (indegrees.get(target) ?? 0) - 1;
      indegrees.set(target, degree);
      if (degree === 0) queue.push(target);
    }
  }
  if (visited !== nodes.length) return invalid('cycle');

  const reachesSummary = new Set([summary.ref]);
  const pending = [summary.ref];
  while (pending.length) {
    const ref = pending.shift();
    if (!ref) continue;
    for (const predecessor of reverse.get(ref) ?? []) {
      if (reachesSummary.has(predecessor)) continue;
      reachesSummary.add(predecessor);
      pending.push(predecessor);
    }
  }
  const orphan = nodes.find((node) => node.type === 'task' && !reachesSummary.has(node.ref));
  return orphan ? invalid('taskWithoutPath', orphan.attributes.title) : { valid: true };
}

export function validateTaskGraphConnection(
  payload: TaskGraphVersionPayload,
  source: string,
  target: string,
): GraphValidation {
  const nodeByRef = new Map(payload.graph.nodes.map((node) => [node.ref, node]));
  if (!nodeByRef.has(source) || !nodeByRef.has(target)) return invalid('missingNode');
  if (source === target) return invalid('selfConnection');
  if (nodeByRef.get(source)?.type === 'summary') return invalid('summaryOutgoing');
  if (payload.graph.edges.some((edge) => edge.source === source && edge.target === target)) {
    return invalid('duplicateConnection');
  }
  const adjacency = new Map(payload.graph.nodes.map((node) => [node.ref, [] as string[]]));
  for (const edge of payload.graph.edges) adjacency.get(edge.source)?.push(edge.target);
  const pending = [target];
  const visited = new Set<string>();
  while (pending.length) {
    const ref = pending.shift();
    if (!ref || visited.has(ref)) continue;
    if (ref === source) return invalid('cycle');
    visited.add(ref);
    pending.push(...(adjacency.get(ref) ?? []));
  }
  return { valid: true };
}

const compactRefAlphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

function compactRef(type: 'task' | 'dependency', existingRefs: Iterable<string>): string {
  const prefix = type === 'task' ? 'n_T' : 'e_D';
  const existing = new Set(existingRefs);
  for (let attempt = 0; attempt < 32; attempt += 1) {
    const bytes = crypto.getRandomValues(new Uint8Array(9));
    const token = Array.from(bytes, (byte) => compactRefAlphabet[byte & 31]).join('');
    const ref = `${prefix}${token}`;
    if (!existing.has(ref)) return ref;
  }
  throw new Error('Unable to generate a unique task graph ref');
}

function summaryRef(existingRefs: Iterable<string>): string {
  const existing = new Set(existingRefs);
  if (!existing.has('n_SUMMARY')) return 'n_SUMMARY';
  let suffix = 2;
  while (existing.has(`n_SUMMARY${suffix}`)) suffix += 1;
  return `n_SUMMARY${suffix}`;
}

function invalid(code: GraphValidationCode, nodeTitle?: string): GraphValidation {
  return { valid: false, code, nodeTitle };
}
