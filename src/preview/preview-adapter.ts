import type { AxiosAdapter } from 'axios';
import { ApiError } from '@/lib/api/errors';
import { mockGraphs, mockRequests } from '@/mock/workbench-data';

/** Offline adapter: no request, including an unhandled action, reaches the backend. */
export const previewAdapter: AxiosAdapter = async (config) => {
  const path = config.url ?? '';
  let data: unknown;
  if (config.method !== 'get') throw new ApiError('UI preview', 403, 'UI_PREVIEW');
  const organizationId = path.match(/organizations\/([^/]+)/)?.[1] ?? 'org-northstar';
  const requestId = path.match(/delivery-requests\/([^/]+)/)?.[1] ?? '';
  const account = { organization_id: organizationId, balance_points: 7200, lock_version: 0, updated_at: '2026-11-08T00:00:00Z' };
  if (path.endsWith('/service-point-account')) data = account;
  else if (path.endsWith('/service-point-entries') || path.endsWith('/deductions')) data = { items: [], next_cursor: null };
  else if (path.endsWith('/service-point-usage')) {
    const nodes = (mockGraphs.find((item) => item.requestId === requestId)?.nodes ?? []).map((node, index) => ({
      node_ref: node.ref, estimated_minutes: node.estimatedMinutes, deducted_minutes: index === 0 ? 180 : 60,
      remaining_minutes: Math.max(0, (node.estimatedMinutes ?? 0) - (index === 0 ? 180 : 60)),
      deducted_points: index === 0 ? 180 : 60, deductible: true, not_deductible_reason: null,
    }));
    data = {
      delivery_request_id: requestId, published_version_id: mockRequests.find((item) => item.id === requestId)?.publishedVersionId ?? '',
      account, nodes, totals: {
        estimated_minutes: nodes.reduce((sum, node) => sum + (node.estimated_minutes ?? 0), 0),
        deducted_minutes: nodes.reduce((sum, node) => sum + node.deducted_minutes, 0),
        deducted_points: nodes.reduce((sum, node) => sum + node.deducted_points, 0),
      },
    };
  } else throw new ApiError('UI preview', 403, 'UI_PREVIEW');
  return { config, status: 200, statusText: 'OK', headers: {}, data: { data } };
};
