import { describe, expect, it } from 'vitest';
import { ApiError } from '@/lib/api/errors';
import { accessStateAfterLeaseError, graphEditorCanvasState } from './task-graph-editor-state';

describe('task graph editor access state', () => {
  it('treats an occupied lease as a readable graph', () => {
    expect(accessStateAfterLeaseError(new ApiError('occupied', 409))).toBe('view');
    expect(graphEditorCanvasState('view', false, false)).toBe('ready');
  });

  it('does not mount the graph while lease acquisition or details are loading', () => {
    expect(graphEditorCanvasState('loading', false, false)).toBe('loading');
    expect(graphEditorCanvasState('edit', true, false)).toBe('loading');
  });

  it('shows failure for lease API errors or failed detail loading', () => {
    expect(accessStateAfterLeaseError(new ApiError('unavailable', 503))).toBe('error');
    expect(graphEditorCanvasState('error', false, false)).toBe('error');
    expect(graphEditorCanvasState('edit', false, true)).toBe('error');
  });
});
