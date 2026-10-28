import { describe, expect, it } from 'vitest';
import { mapDeliveryRequestListItem, mapDeliveryVersion, mapDeveloperProfile, mapOrganizationInvitation, mapOrganizationMember, mapReviewDiff, mapTaskComments, mapTaskGraph } from './mappers';
import type { CreatedOrganizationInvitation, DeliveryRequestListItem, DeliveryRequestVersionDiff, DeliveryRequestVersionSummary, DeveloperProfile, OrganizationInvitation, TaskGraphDocument, TaskNodeCommentWithAuthor } from './types';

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

const comment: TaskNodeCommentWithAuthor = {
  id: 'comment-1',
  node_ref: 'n_ABCDEF',
  developer_profile_id: profile.id,
  developer_profile: { id: profile.id, name: profile.name, avatar_uri: null },
  content: 'Implementation is ready for review.',
  created_at: '2026-10-22T11:00:00.000Z',
  updated_at: '2026-10-22T11:00:00.000Z',
};

describe('API mappers', () => {
  it('maps the first technology as the concise developer role', () => {
    expect(mapDeveloperProfile(profile).role).toBe('TypeScript');
  });

  it('reads the comment author embedded in the batched response', () => {
    const [mapped] = mapTaskComments([comment], 'request-1');

    expect(mapped).toMatchObject({
      developerProfileId: profile.id,
      author: 'Mira Chen',
      nodeRef: 'n_ABCDEF',
    });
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

describe('mapDeliveryVersion', () => {
  const summary: DeliveryRequestVersionSummary = {
    id: 'version-1',
    delivery_request_id: 'request-1',
    content_hash: 'hash',
    name: null,
    description: null,
    is_autosaved: false,
    source_agent_analysis_id: null,
    created_by_type: 'user',
    created_by_id: 'user-1',
    created_at: '2026-10-27T00:00:00.000Z',
  };

  it('maps a version list summary without a graph payload', () => {
    expect(mapDeliveryVersion(summary)).toMatchObject({ id: 'version-1', nodeCount: null, versionPayload: null });
  });

  it('counts only task nodes when the payload is present', () => {
    const mapped = mapDeliveryVersion({
      ...summary,
      version_payload: {
        schema_version: 'task-graph-version/v1',
        graph: {
          nodes: [
            { ref: 'n_TASK01', type: 'task', attributes: { title: 'Task', description: '', estimated_minutes: null, estimate_source: null } },
            { ref: 'n_DONE01', type: 'summary', attributes: { title: 'Done' } },
          ],
          edges: [],
        },
      },
    });

    expect(mapped.nodeCount).toBe(1);
  });
});

describe('organization access mappers', () => {
  const invitation: OrganizationInvitation = {
    id: 'invitation-1',
    organization_id: 'organization-1',
    email: 'a***@corp.com',
    role: 'collaborator',
    status: 'pending',
    delivery_status: 'queued',
    delivery_attempts: 0,
    invited_by_hub_user_id: 'user-1',
    invited_by_username: 'Mira Chen',
    accepted_by_hub_user_id: null,
    accepted_by_username: null,
    expires_at: '2026-10-26T08:00:00.000Z',
    sent_at: null,
    first_opened_at: null,
    created_at: '2026-10-24T08:00:00.000Z',
    updated_at: '2026-10-24T08:00:00.000Z',
  };

  it('keeps the masked email and the inviter name without the raw address', () => {
    expect(mapOrganizationInvitation(invitation)).toEqual({
      id: 'invitation-1',
      maskedEmail: 'a***@corp.com',
      status: 'pending',
      deliveryStatus: 'queued',
      invitedByHubUserId: 'user-1',
      invitedByUsername: 'Mira Chen',
      acceptedByUsername: null,
      expiresAt: '2026-10-26T08:00:00.000Z',
      sentAt: null,
      firstOpenedAt: null,
      createdAt: '2026-10-24T08:00:00.000Z',
    });
  });

  it('drops the one-time token from the mapped invitation', () => {
    const created: CreatedOrganizationInvitation = { ...invitation, invite_token: '0123456789abcdef0123456789abcdef' };

    expect(mapOrganizationInvitation(created)).not.toHaveProperty('invite_token');
  });

  it('maps a member whose display name could not be resolved', () => {
    expect(mapOrganizationMember({
      membership_id: 'membership-1',
      hub_user_id: 'user-2',
      username: null,
      role: 'collaborator',
      joined_at: '2026-10-24T08:00:00.000Z',
    })).toEqual({
      membershipId: 'membership-1',
      hubUserId: 'user-2',
      username: null,
      role: 'collaborator',
      joinedAt: '2026-10-24T08:00:00.000Z',
    });
  });
});
