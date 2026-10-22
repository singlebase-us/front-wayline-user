import { describe, expect, it } from 'vitest';
import { mapDeliveryRequestListItem, mapDeveloperProfile, mapReviewDiff, mapTaskComments, mapTaskGraph } from './mappers';
import type { DeliveryRequestListItem, DeliveryRequestVersionDiff, DeveloperProfile, TaskGraphDocument, TaskNodeComment } from './types';

const profile: DeveloperProfile = {
  id: 'developer-1',
  name: 'Mira Chen',
  avatar_uri: null,
  bio: 'Frontend engineer',
  technology_stack: 'TypeScript · React · Playwright',
  strengths: 'Product engineering',
  created_at: '2026-10-22T10:00:00.000Z',
  updated_at: '2026-10-22T10:00:00.000Z',
};

const comment: TaskNodeComment = {
  id: 'comment-1',
  node_ref: 'n_ABCDEF',
  developer_profile_id: profile.id,
  content: 'Implementation is ready for review.',
  created_at: '2026-10-22T11:00:00.000Z',
  updated_at: '2026-10-22T11:00:00.000Z',
};

describe('API mappers', () => {
  it('maps the first technology as the concise developer role', () => {
    expect(mapDeveloperProfile(profile).role).toBe('TypeScript');
  });

  it('resolves comment authors through developer_profile_id', () => {
    const developer = mapDeveloperProfile(profile);
    const [mapped] = mapTaskComments([comment], 'request-1', [developer]);

    expect(mapped).toMatchObject({
      developerProfileId: profile.id,
      author: 'Mira Chen',
      nodeRef: 'n_ABCDEF',
    });
  });

  it('leaves a missing profile name empty for the localized delivery-team fallback', () => {
    expect(mapTaskComments([comment], 'request-1', [])[0]?.author).toBe('');
  });

  it('maps the open approval summary returned by the request list', () => {
    const request: DeliveryRequestListItem = {
      id: 'request-1', organization_id: 'organization-1', task_group_id: 'group-1',
      title: 'Request', description: 'Description', status: 'planning',
      current_version_id: 'version-2', published_version_id: 'version-1', lock_version: 2,
      user_id: 'user-1', created_at: '2026-10-23T00:00:00.000Z', updated_at: '2026-10-23T01:00:00.000Z',
      open_change: {
        id: 'change-1', status: 'waiting_review', user_confirmed: true, admin_confirmed: false,
        updated_at: '2026-10-23T01:00:00.000Z',
      },
    };

    expect(mapDeliveryRequestListItem(request).openChange).toEqual({
      id: 'change-1', status: 'waiting_review', userConfirmed: true, adminConfirmed: false,
      updatedAt: '2026-10-23T01:00:00.000Z',
    });
  });

  it('formats added-node estimates with the shared day-aware display rule', () => {
    const diff: DeliveryRequestVersionDiff = {
      nodes: {
        added: [{ ref: 'n_TASK001', type: 'task', attributes: { title: 'Long task', description: 'Work', estimated_minutes: 1_500, estimate_source: 'manual' } }],
        removed: [],
        updated: [],
      },
      edges: { added: [], removed: [], updated: [] },
    };

    expect(mapReviewDiff(diff).added[0]?.estimate).toBe('1.0 DAY');
  });
});

describe('mapTaskGraph', () => {
  it('does not invent a summary node for an empty graph', () => {
    const document: TaskGraphDocument = {
      schema_version: 'graph-document/v3',
      graph_type: 'task-graph/v1',
      graph_id: 'request-1',
      published_version_id: 'version-1',
      nodes: [],
      edges: [],
    };

    expect(mapTaskGraph(document).summary).toBeNull();
  });
});
