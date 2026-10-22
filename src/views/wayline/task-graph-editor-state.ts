import { ApiError } from '@/lib/api/errors';

export type GraphEditorAccessState = 'loading' | 'edit' | 'view' | 'error';
export type GraphEditorCanvasState = 'loading' | 'ready' | 'error';

export function accessStateAfterLeaseError(error: unknown): GraphEditorAccessState {
  return error instanceof ApiError && error.status === 409 ? 'view' : 'error';
}

export function graphEditorCanvasState(
  accessState: GraphEditorAccessState,
  detailsLoading: boolean,
  detailsFailed: boolean,
): GraphEditorCanvasState {
  if (accessState === 'error' || detailsFailed) return 'error';
  if (accessState === 'loading' || detailsLoading) return 'loading';
  return 'ready';
}
