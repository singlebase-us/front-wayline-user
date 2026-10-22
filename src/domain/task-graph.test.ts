import { describe, expect, it } from 'vitest';
import {
  canonicalizeTaskGraph,
  validateTaskGraph,
  validateTaskGraphConnection,
} from './task-graph';
import type { TaskGraphVersionPayload } from './workbench';

function validGraph(): TaskGraphVersionPayload {
  return {
    schema_version: 'task-graph-version/v1',
    graph: {
      nodes: [
        { ref: 'n_TASK', type: 'task', attributes: { title: 'Build', description: 'Build it', estimated_minutes: 60, estimate_source: 'manual' } },
        { ref: 'n_SUMMARY', type: 'summary', attributes: { title: 'Done' } },
      ],
      edges: [{ ref: 'e_DONE', source: 'n_TASK', target: 'n_SUMMARY' }],
    },
  };
}

describe('task graph validation', () => {
  it('accepts a DAG where every task reaches the final objective', () => {
    expect(validateTaskGraph(validGraph())).toEqual({ valid: true });
  });

  it('rejects cycles before they are connected', () => {
    const graph = validGraph();
    graph.graph.nodes.splice(1, 0, {
      ref: 'n_NEXT', type: 'task', attributes: { title: 'Verify', description: 'Verify it', estimated_minutes: null, estimate_source: null },
    });
    graph.graph.edges = [
      { ref: 'e_ONE', source: 'n_TASK', target: 'n_NEXT' },
      { ref: 'e_TWO', source: 'n_NEXT', target: 'n_SUMMARY' },
    ];
    expect(validateTaskGraphConnection(graph, 'n_NEXT', 'n_TASK').code).toBe('cycle');
  });

  it('requires estimate and source to be changed as one structural fact', () => {
    const graph = validGraph();
    const task = graph.graph.nodes[0];
    if (task?.type === 'task') task.attributes.estimate_source = null;
    expect(validateTaskGraph(graph).code).toBe('estimatePair');
  });

  it('canonicalizes ordering without mutating the working graph', () => {
    const graph = validGraph();
    graph.graph.nodes.reverse();
    const result = canonicalizeTaskGraph(graph);
    expect(result.graph.nodes.map((node) => node.ref)).toEqual(['n_SUMMARY', 'n_TASK']);
    expect(graph.graph.nodes.map((node) => node.ref)).toEqual(['n_SUMMARY', 'n_TASK']);
    expect(result).not.toBe(graph);
  });
});
