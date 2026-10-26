import type { DeliveryRequest, DeliveryStatus, TaskComment, TaskGroup } from '@/domain/workbench';

export interface SingleFlightRef<T> {
  current: Promise<T> | null;
}

interface SingleFlightLifecycle {
  onStart?: () => void;
  onFinish?: () => void;
}

export function runSingleFlight<T>(
  activeRequest: SingleFlightRef<T>,
  operation: () => Promise<T>,
  lifecycle: SingleFlightLifecycle = {},
): Promise<T> {
  if (activeRequest.current) return activeRequest.current;

  lifecycle.onStart?.();
  let request: Promise<T>;
  try {
    request = operation();
  } catch (error) {
    lifecycle.onFinish?.();
    throw error;
  }
  activeRequest.current = request;
  const clear = () => {
    if (activeRequest.current !== request) return;
    activeRequest.current = null;
    lifecycle.onFinish?.();
  };
  void request.then(clear, clear);
  return request;
}

export function runKeyedSingleFlight<Key, Value>(
  activeRequests: Map<Key, Promise<Value>>,
  key: Key,
  operation: () => Promise<Value>,
): Promise<Value> {
  const activeRequest = activeRequests.get(key);
  if (activeRequest) return activeRequest;

  const request = operation();
  activeRequests.set(key, request);
  const clear = () => {
    if (activeRequests.get(key) === request) activeRequests.delete(key);
  };
  void request.then(clear, clear);
  return request;
}

export function shouldResetRequestDetails(
  loadedOrganizationId: string | null,
  requestedOrganizationId: string,
): boolean {
  return loadedOrganizationId !== requestedOrganizationId;
}

/** 邀请链接只能由前端 origin 拼出：hub 不知道部署地址，后端只返回一次性 token。 */
export function buildInviteUrl(origin: string, token: string): string {
  const url = new URL('/invite', origin);
  url.searchParams.set('token', token);
  return url.toString();
}

export function filterRequests(
  requests: DeliveryRequest[],
  organizationId: string,
  status: DeliveryStatus | 'all',
  groupId: string | 'all',
): DeliveryRequest[] {
  return requests
    .filter((item) => item.organizationId === organizationId)
    .filter((item) => status === 'all' || item.status === status)
    .filter((item) => groupId === 'all' || item.taskGroupId === groupId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function reorderTaskGroups(
  groups: TaskGroup[],
  organizationId: string,
  sourceId: string,
  targetId: string,
  position: 'before' | 'after',
): TaskGroup[] {
  const scoped = groups.filter((item) => item.organizationId === organizationId);
  const sourceIndex = scoped.findIndex((item) => item.id === sourceId);
  const targetIndex = scoped.findIndex((item) => item.id === targetId);
  if (sourceIndex < 0 || targetIndex < 0 || sourceIndex === targetIndex) return groups;

  const reordered = [...scoped];
  const [source] = reordered.splice(sourceIndex, 1);
  if (!source) return groups;
  const adjustedTargetIndex = reordered.findIndex((item) => item.id === targetId);
  reordered.splice(adjustedTargetIndex + (position === 'after' ? 1 : 0), 0, source);

  let scopedIndex = 0;
  return groups.map((item) => item.organizationId === organizationId ? reordered[scopedIndex++] ?? item : item);
}

export function moveRequestToGroup(
  requests: DeliveryRequest[],
  requestId: string,
  groupId: string,
): DeliveryRequest[] {
  return requests.map((request) => request.id === requestId
    ? { ...request, taskGroupId: groupId }
    : request);
}

export function rollbackRequestGroupMove(
  requests: DeliveryRequest[],
  previous: DeliveryRequest,
  optimisticGroupId: string,
): DeliveryRequest[] {
  return requests.map((request) => request.id === previous.id && request.taskGroupId === optimisticGroupId
    ? previous
    : request);
}

function nodeCommentPrefix(requestId: string): string {
  return `${requestId}:`;
}

export function nodeCommentCacheKey(requestId: string, nodeRef: string): string {
  return `${nodeCommentPrefix(requestId)}${nodeRef}`;
}

/** 节点评论按需求失效：重新加载某个需求详情时，其他需求已看过的节点仍保留缓存。 */
export function retainNodeCommentCacheKeys(keys: Iterable<string>, requestId: string): string[] {
  const prefix = nodeCommentPrefix(requestId);
  return [...keys].filter((key) => !key.startsWith(prefix));
}

/** 用最新取回的节点评论替换该节点的旧记录，其他需求的沟通记录保持不动。 */
export function mergeNodeComments(
  comments: TaskComment[],
  requestId: string,
  nodeRef: string,
  fetched: TaskComment[],
): TaskComment[] {
  return [
    ...comments.filter((item) => !(item.requestId === requestId && item.nodeRef === nodeRef)),
    ...fetched,
  ];
}
