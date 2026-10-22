import { describe, expect, it } from 'vitest';
import type { TaskGraphVersionDiff, TaskGraphVersionPayload } from '@/domain/workbench';
import { buildTaskGraphApprovalPreview } from '@/domain/task-graph-approval-preview';

describe('task graph approval preview', () => {
  it('shows the candidate graph while retaining removed nodes and field-level changes', () => {
    const preview = buildTaskGraphApprovalPreview(baselinePayload(), diffFixture());

    expect(preview.payload.graph.nodes.map((node) => node.ref)).toEqual([
      'task-update',
      'task-remove',
      'summary',
      'task-add',
    ]);
    expect(preview.payload.graph.nodes.find((node) => node.ref === 'task-update')?.attributes).toMatchObject({
      title: '实现审批预览',
      description: '展示字段级差异',
    });
    expect(preview.changes.nodes['task-update']).toMatchObject({
      kind: 'updated',
      changedFields: ['title', 'description', 'estimated_minutes'],
    });
    expect(preview.changes.nodes['task-add']?.kind).toBe('added');
    expect(preview.changes.nodes['task-remove']?.kind).toBe('removed');
    expect(preview.changes.edges['edge-update']?.kind).toBe('updated');
    expect(preview.changes.edges['edge-add']?.kind).toBe('added');
    expect(preview.changes.edges['edge-remove']?.kind).toBe('removed');
  });
});

function baselinePayload(): TaskGraphVersionPayload {
  return {
    schema_version: 'task-graph-version/v1',
    graph: {
      nodes: [
        { ref: 'task-update', type: 'task', attributes: { title: '实现预览', description: '展示图差异', estimated_minutes: 60, estimate_source: 'manual' } },
        { ref: 'task-remove', type: 'task', attributes: { title: '旧任务', description: '将被删除', estimated_minutes: null, estimate_source: null } },
        { ref: 'summary', type: 'summary', attributes: { title: '完成迭代' } },
      ],
      edges: [
        { ref: 'edge-update', source: 'task-update', target: 'summary' },
        { ref: 'edge-remove', source: 'task-remove', target: 'summary' },
      ],
    },
  };
}

function diffFixture(): TaskGraphVersionDiff {
  return {
    nodes: {
      added: [{ ref: 'task-add', type: 'task', attributes: { title: '补充测试', description: '覆盖差异图', estimated_minutes: 30, estimate_source: 'manual' } }],
      removed: [{ ref: 'task-remove', type: 'task', attributes: { title: '旧任务', description: '将被删除', estimated_minutes: null, estimate_source: null } }],
      updated: [{
        before: { ref: 'task-update', type: 'task', attributes: { title: '实现预览', description: '展示图差异', estimated_minutes: 60, estimate_source: 'manual' } },
        after: { ref: 'task-update', type: 'task', attributes: { title: '实现审批预览', description: '展示字段级差异', estimated_minutes: 90, estimate_source: 'manual' } },
      }],
    },
    edges: {
      added: [{ ref: 'edge-add', source: 'task-add', target: 'summary' }],
      removed: [{ ref: 'edge-remove', source: 'task-remove', target: 'summary' }],
      updated: [{
        before: { ref: 'edge-update', source: 'task-update', target: 'summary' },
        after: { ref: 'edge-update', source: 'task-update', target: 'task-add' },
      }],
    },
  };
}
