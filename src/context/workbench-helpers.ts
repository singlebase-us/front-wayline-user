import type { DeliveryRequest, DeliveryStatus, TaskGroup } from '@/domain/workbench';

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
