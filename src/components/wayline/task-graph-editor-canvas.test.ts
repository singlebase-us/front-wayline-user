import { describe, expect, it } from 'vitest';
import { flowNode, independentTaskPosition } from './task-graph-editor-canvas';

describe('task graph editor node placement', () => {
  it('places the first free task before the final objective without creating ordering semantics', () => {
    const summary = flowNode(
      { ref: 'n_SUMMARY', type: 'summary', attributes: { title: 'Done' } },
      { x: 920, y: 160 },
    );

    expect(independentTaskPosition([summary])).toEqual({ x: 560, y: 160 });
  });

  it('stages later free tasks below existing tasks instead of prepending them', () => {
    const task = flowNode(
      { ref: 'n_TASK', type: 'task', attributes: { title: 'Start', description: 'Begin here', estimated_minutes: null, estimate_source: null } },
      { x: 320, y: 140 },
    );
    const summary = flowNode(
      { ref: 'n_SUMMARY', type: 'summary', attributes: { title: 'Done' } },
      { x: 920, y: 160 },
    );

    expect(independentTaskPosition([task, summary])).toEqual({ x: 320, y: 334 });
  });
});
