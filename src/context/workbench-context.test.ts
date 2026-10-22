import { describe, expect, it } from 'vitest';
import { filterRequests, reorderTaskGroups } from './workbench-helpers';
import { mockGroups, mockRequests } from '@/mock/workbench-data';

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

