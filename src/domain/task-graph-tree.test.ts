import { describe, expect, it } from 'vitest';
import type { TaskGraphVersionNode, TaskGraphVersionPayload } from '@/domain/workbench';
import { buildTaskGraphTree, type TaskGraphTreeItem } from './task-graph-tree';

const task = (ref: string): TaskGraphVersionNode => ({
  ref, type: 'task', attributes: { title: ref, description: '', estimated_minutes: null, estimate_source: null },
});
const goal: TaskGraphVersionNode = { ref: 'goal', type: 'summary', attributes: { title: 'goal' } };

function payload(nodes: TaskGraphVersionNode[], edges: Array<[string, string]>): TaskGraphVersionPayload {
  return {
    schema_version: 'task-graph-version/v1',
    graph: { nodes, edges: edges.map(([source, target], index) => ({ ref: `e${index}`, source, target })) },
  };
}

const shape = (items: TaskGraphTreeItem[]): unknown => items.map((item) => (item.children.length ? { [item.node.ref]: shape(item.children) } : item.node.ref));

describe('buildTaskGraphTree', () => {
  it('roots the tree at the final goal with predecessors as children', () => {
    const tree = buildTaskGraphTree(payload([task('a'), task('b'), task('c'), goal], [['a', 'b'], ['b', 'goal'], ['c', 'goal']]));
    expect(shape(tree)).toEqual([{ goal: [{ b: ['a'] }, 'c'] }]);
  });

  it('lists a task with several successors once, under the nearest one', () => {
    // a feeds both b and goal directly.
    const tree = buildTaskGraphTree(payload([task('a'), task('b'), goal], [['a', 'b'], ['a', 'goal'], ['b', 'goal']]));
    expect(shape(tree)).toEqual([{ goal: ['a', 'b'] }]);
  });

  it('keeps nodes that do not reach the goal as extra roots', () => {
    const tree = buildTaskGraphTree(payload([task('a'), task('loose'), task('child'), goal], [['a', 'goal'], ['child', 'loose']]));
    expect(shape(tree)).toEqual([{ goal: ['a'] }, { loose: ['child'] }]);
  });

  it('places every node exactly once even with a cycle', () => {
    const tree = buildTaskGraphTree(payload([task('a'), task('b')], [['a', 'b'], ['b', 'a']]));
    const refs: string[] = [];
    const walk = (items: TaskGraphTreeItem[]) => items.forEach((item) => { refs.push(item.node.ref); walk(item.children); });
    walk(tree);
    expect(refs.sort()).toEqual(['a', 'b']);
  });
});
