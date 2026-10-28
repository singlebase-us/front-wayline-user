import { describe, expect, it } from 'vitest';
import { flowEdge, flowNode, centeredTaskPosition, highlightOutgoingEdges, taskNodeStatusClass } from './task-graph-editor-canvas';

describe('task graph editor node placement', () => {
  it('centers a new task on the visible viewport center', () => {
    expect(centeredTaskPosition({ x: 500, y: 300 }, [])).toEqual({ x: 374, y: 225 });
  });

  it('staggers repeated additions so new tasks do not stack exactly', () => {
    const task = flowNode(
      { ref: 'n_TASK', type: 'task', attributes: { title: 'Start', description: 'Begin here', estimated_minutes: null, estimate_source: null } },
      { x: 374, y: 225 },
    );

    expect(centeredTaskPosition({ x: 500, y: 300 }, [task])).toEqual({ x: 406, y: 257 });
  });
});

describe('task graph node status indicator', () => {
  it('maps task execution states to their left-edge indicator classes', () => {
    expect(taskNodeStatusClass('completed')).toBe('is-completed');
    expect(taskNodeStatusClass('designing')).toBe('is-in-progress');
    expect(taskNodeStatusClass('implementing')).toBe('is-in-progress');
    expect(taskNodeStatusClass('not_started')).toBe('is-not-started');
    expect(taskNodeStatusClass()).toBe('is-not-started');
  });
});

describe('highlightOutgoingEdges', () => {
  const edges = [
    flowEdge({ ref: 'e_out', source: 'n_a', target: 'n_b' }),
    flowEdge({ ref: 'e_in', source: 'n_c', target: 'n_a' }),
    flowEdge({ ref: 'e_added', source: 'n_a', target: 'n_d' }, { kind: 'added' }),
  ];

  it('leaves every edge untouched when no node is selected', () => {
    expect(highlightOutgoingEdges(edges, null)).toBe(edges);
  });

  it('highlights only the edges leaving the selected node and keeps diff colours', () => {
    const [outgoing, incoming, added] = highlightOutgoingEdges(edges, 'n_a');
    expect(outgoing?.style).toMatchObject({ stroke: '#da5c2c', strokeWidth: 2.4 });
    expect(outgoing?.markerEnd).toMatchObject({ color: '#da5c2c' });
    expect(outgoing?.zIndex).toBe(1);
    expect(incoming).toBe(edges[1]);
    expect(added?.style).toMatchObject({ stroke: '#55b978', strokeWidth: 3.4 });
  });
});
