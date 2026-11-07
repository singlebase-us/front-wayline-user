import { describe, expect, it, vi } from 'vitest';
import type { TaskComment } from '@/domain/workbench';
import { applyTaskGroupOrder, buildInviteUrl, filterRequests, mergeNodeComments, moveRequestToGroup, nodeCommentCacheKey, reorderTaskGroups, retainNodeCommentCacheKeys, rollbackRequestGroupMove, runKeyedSingleFlight, runSingleFlight, shouldResetRequestDetails } from './workbench-helpers';
import { mockGroups, mockRequests } from '@/mock/workbench-data';

describe('buildInviteUrl', () => {
  it('builds the landing link from the browser origin and the one-time token', () => {
    expect(buildInviteUrl('https://wayline.app', '0123456789abcdef0123456789abcdef'))
      .toBe('https://wayline.app/invite?token=0123456789abcdef0123456789abcdef');
  });

  it('keeps a local dev origin with its port instead of trusting a server-provided URL', () => {
    expect(buildInviteUrl('http://localhost:5173', 'a'.repeat(32)))
      .toBe(`http://localhost:5173/invite?token=${'a'.repeat(32)}`);
  });
});

describe('filterRequests', () => {
  it('scopes by organization before applying status and group filters', () => {
    const result = filterRequests(mockRequests, 'org-northstar', 'planning', 'group-platform');
    expect(result.map((item) => item.id)).toEqual(['request-audit']);
  });

  it('sorts matching requests by latest update', () => {
    const result = filterRequests(mockRequests, 'org-northstar', 'all', 'all');
    expect(result[0].id).toBe('request-checkout');
  });
});
describe('reorderTaskGroups', () => {
  it('reorders only groups in the selected organization', () => {
    const result = reorderTaskGroups(mockGroups, 'org-northstar', 'group-platform', 'group-default', 'before');

    expect(result.filter((item) => item.organizationId === 'org-northstar').map((item) => item.id)).toEqual([
      'group-platform',
      'group-default',
      'group-growth',
    ]);
    expect(result.find((item) => item.organizationId === 'org-signal')?.id).toBe('group-signal-default');
  });

  it('can place a group after its target', () => {
    const result = reorderTaskGroups(mockGroups, 'org-northstar', 'group-default', 'group-platform', 'after');
    expect(result.filter((item) => item.organizationId === 'org-northstar').map((item) => item.id)).toEqual([
      'group-growth',
      'group-platform',
      'group-default',
    ]);
  });
});

describe('optimistic request movement', () => {
  it('moves a request to its target group before the server responds', () => {
    const request = mockRequests[0];
    expect(request).toBeDefined();
    if (!request) return;

    const result = moveRequestToGroup(mockRequests, request.id, 'group-growth');

    expect(result.find((item) => item.id === request.id)?.taskGroupId).toBe('group-growth');
    expect(result.filter((item) => item.id !== request.id)).toEqual(mockRequests.filter((item) => item.id !== request.id));
  });

  it('rolls back a failed move without overwriting a newer move', () => {
    const previous = mockRequests[0];
    expect(previous).toBeDefined();
    if (!previous) return;
    const optimistic = moveRequestToGroup(mockRequests, previous.id, 'group-growth');
    expect(rollbackRequestGroupMove(optimistic, previous, 'group-growth')).toEqual(mockRequests);

    const movedAgain = moveRequestToGroup(optimistic, previous.id, 'group-default');
    expect(rollbackRequestGroupMove(movedAgain, previous, 'group-growth')).toEqual(movedAgain);
  });
});

describe('shouldResetRequestDetails', () => {
  it('does not clear a detail graph when the same organization resource load finishes later', () => {
    expect(shouldResetRequestDetails('organization-1', 'organization-1')).toBe(false);
  });

  it('clears organization-scoped details when the selected organization changes', () => {
    expect(shouldResetRequestDetails('organization-1', 'organization-2')).toBe(true);
    expect(shouldResetRequestDetails(null, 'organization-1')).toBe(true);
  });
});

describe('runSingleFlight', () => {
  it('shares one in-flight creation request across repeated submits', async () => {
    let resolveRequest: (() => void) | undefined;
    const request = new Promise<void>((resolve) => {
      resolveRequest = resolve;
    });
    const operation = vi.fn(() => request);
    const activeRequest = { current: null };

    const first = runSingleFlight(activeRequest, operation);
    const second = runSingleFlight(activeRequest, operation);

    expect(operation).toHaveBeenCalledTimes(1);
    expect(second).toBe(first);

    resolveRequest?.();
    await first;
  });

  it('reports pending state around one shared in-flight write', async () => {
    let resolveRequest: (() => void) | undefined;
    const request = new Promise<void>((resolve) => {
      resolveRequest = resolve;
    });
    const pendingStates: boolean[] = [];
    const activeRequest = { current: null };

    const first = runSingleFlight(activeRequest, () => request, {
      onStart: () => pendingStates.push(true),
      onFinish: () => pendingStates.push(false),
    });
    const second = runSingleFlight(activeRequest, () => request, {
      onStart: () => pendingStates.push(true),
      onFinish: () => pendingStates.push(false),
    });

    expect(first).toBe(second);
    expect(pendingStates).toEqual([true]);

    resolveRequest?.();
    await first;
    expect(pendingStates).toEqual([true, false]);
  });
});

describe('runKeyedSingleFlight', () => {
  it('deduplicates concurrent detail loads but fetches fresh data after completion', async () => {
    const activeRequests = new Map<string, Promise<string>>();
    let resolveFirst: ((value: string) => void) | undefined;
    const firstRequest = new Promise<string>((resolve) => {
      resolveFirst = resolve;
    });
    const operation = vi.fn()
      .mockReturnValueOnce(firstRequest)
      .mockResolvedValueOnce('fresh graph');

    const first = runKeyedSingleFlight(activeRequests, 'request-1', operation);
    const duplicate = runKeyedSingleFlight(activeRequests, 'request-1', operation);
    expect(duplicate).toBe(first);
    expect(operation).toHaveBeenCalledTimes(1);

    resolveFirst?.('old graph');
    await first;
    const refreshed = runKeyedSingleFlight(activeRequests, 'request-1', operation);

    await expect(refreshed).resolves.toBe('fresh graph');
    expect(operation).toHaveBeenCalledTimes(2);
  });
});

function comment(id: string, requestId: string, nodeRef: string): TaskComment {
  return {
    id,
    requestId,
    nodeRef,
    developerProfileId: `dev-${id}`,
    author: 'Ada',
    content: `comment ${id}`,
    createdAt: '2026-10-27T00:00:00Z',
  };
}

describe('node comment lazy loading', () => {
  it('scopes the cache key to the request so identical node refs do not collide', () => {
    expect(nodeCommentCacheKey('request-1', 'n_backend')).toBe('request-1:n_backend');
    expect(nodeCommentCacheKey('request-1', 'n_backend')).not.toBe(nodeCommentCacheKey('request-2', 'n_backend'));
  });

  it('invalidates only the reloaded request when dropping cached nodes', () => {
    const cached = [
      nodeCommentCacheKey('request-1', 'n_backend'),
      nodeCommentCacheKey('request-1', 'n_frontend'),
      nodeCommentCacheKey('request-2', 'n_backend'),
    ];
    expect(retainNodeCommentCacheKeys(cached, 'request-1'))
      .toEqual([nodeCommentCacheKey('request-2', 'n_backend')]);
  });

  it('replaces the visited node while keeping other nodes and other requests', () => {
    const existing = [
      comment('c1', 'request-1', 'n_backend'),
      comment('c2', 'request-1', 'n_frontend'),
      comment('c3', 'request-2', 'n_backend'),
    ];

    const result = mergeNodeComments(existing, 'request-1', 'n_backend', [comment('c9', 'request-1', 'n_backend')]);
    expect(result.map((item) => item.id)).toEqual(['c2', 'c3', 'c9']);
  });
});

describe('applyTaskGroupOrder', () => {
  const group = (id: string, organizationId = 'org-a') => ({ ...mockGroups[0], id, organizationId });

  it('sorts an organization by the saved order and appends groups that are not in it', () => {
    const groups = [group('a'), group('b'), group('other', 'org-b'), group('c'), group('new')];
    const result = applyTaskGroupOrder(groups, 'org-a', ['c', 'a', 'b']);
    expect(result.map((item) => item.id)).toEqual(['c', 'a', 'other', 'b', 'new']);
  });

  it('ignores saved ids that no longer exist and leaves groups untouched without an order', () => {
    const groups = [group('a'), group('b')];
    expect(applyTaskGroupOrder(groups, 'org-a', ['gone', 'b']).map((item) => item.id)).toEqual(['b', 'a']);
    expect(applyTaskGroupOrder(groups, 'org-a', [])).toBe(groups);
  });
});
