import { describe, expect, it } from 'vitest';
import { mapDeveloperProfile, mapTaskComments } from './mappers';
import type { DeveloperProfile, TaskNodeComment } from './types';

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
});
