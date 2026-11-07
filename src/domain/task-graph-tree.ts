import type { TaskGraphVersionNode, TaskGraphVersionPayload } from '@/domain/workbench';

export interface TaskGraphTreeItem {
  node: TaskGraphVersionNode;
  children: TaskGraphTreeItem[];
}

/**
 * Turns the task graph (a DAG that converges on the final goal) into a tree for
 * navigation: the final goal is the root and each node's children are the tasks
 * that lead into it. A task feeding several successors is listed once, under the
 * first one reached, so every node appears exactly once. Nodes that never reach a
 * final goal (e.g. a draft in progress) become extra roots.
 */
export function buildTaskGraphTree(payload: TaskGraphVersionPayload): TaskGraphTreeItem[] {
  const { nodes, edges } = payload.graph;
  const byRef = new Map(nodes.map((node) => [node.ref, node]));
  const incoming = new Map<string, string[]>();
  for (const edge of edges) {
    if (!byRef.has(edge.source) || !byRef.has(edge.target)) continue;
    incoming.set(edge.target, [...(incoming.get(edge.target) ?? []), edge.source]);
  }

  const placed = new Set<string>();
  // Breadth-first so a shared task sits under its nearest successor, not a deep one.
  const grow = (roots: TaskGraphVersionNode[]): TaskGraphTreeItem[] => {
    const items = roots.map((node) => ({ node, children: [] as TaskGraphTreeItem[] }));
    items.forEach((item) => placed.add(item.node.ref));
    let frontier = items;
    while (frontier.length) {
      const next: TaskGraphTreeItem[] = [];
      for (const item of frontier) {
        for (const ref of incoming.get(item.node.ref) ?? []) {
          if (placed.has(ref)) continue;
          placed.add(ref);
          const child = { node: byRef.get(ref)!, children: [] };
          item.children.push(child);
          next.push(child);
        }
      }
      frontier = next;
    }
    return items;
  };

  const tree = grow(nodes.filter((node) => node.type === 'summary'));
  // Anything left never reaches a final goal; root it at its own sink(s).
  const hasOutgoing = new Set(edges.map((edge) => edge.source));
  const unplacedSinks = nodes.filter((node) => !placed.has(node.ref) && !hasOutgoing.has(node.ref));
  tree.push(...grow(unplacedSinks));
  tree.push(...grow(nodes.filter((node) => !placed.has(node.ref))));
  return tree;
}
