import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios';

describe('Hub User API services', () => {
  afterEach(() => vi.resetModules());

  it('uses the Gateway user namespace for login and unwraps the response envelope', async () => {
    const { apiClient } = await import('./client');
    const { authApi } = await import('./services');
    let captured: InternalAxiosRequestConfig | null = null;
    apiClient.defaults.adapter = async (config): Promise<AxiosResponse> => {
      captured = config;
      return {
        data: {
          code: 0,
          message: 'ok',
          data: {
            access_token: 'access',
            refresh_token: 'refresh',
            token_type: 'Bearer',
            expires_in: 900,
            refresh_expires_in: 604_800,
            user: { id: 'user-id', username: 'Alice', email: 'alice@example.com', avatar_uri: null, contact_info: {} },
          },
        },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    };

    const result = await authApi.login({ email: 'alice@example.com', password: 'secret' });

    expect(result.access_token).toBe('access');
    expect((captured as unknown as InternalAxiosRequestConfig).url).toBe('/user/api/v1/user/login');
  });

  it('sends the registration invite code in the snake_case wire contract', async () => {
    const { apiClient } = await import('./client');
    const { authApi } = await import('./services');
    let captured: InternalAxiosRequestConfig | null = null;
    apiClient.defaults.adapter = async (config): Promise<AxiosResponse> => {
      captured = config;
      return {
        data: { code: 0, message: 'ok', data: {} },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    };

    await authApi.register({ username: 'Alice', email: 'alice@example.com', password: 'secret-pass', invite_code: 'WAYLINE-2026' });

    const request = captured as unknown as InternalAxiosRequestConfig;
    expect(request.url).toBe('/user/api/v1/user/register');
    expect(JSON.parse(request.data as string)).toEqual({
      username: 'Alice',
      email: 'alice@example.com',
      password: 'secret-pass',
      invite_code: 'WAYLINE-2026',
    });
  });

  it('uses the Gateway hub namespace and does not expose execution writes', async () => {
    const { apiClient } = await import('./client');
    const services = await import('./services');
    let captured: InternalAxiosRequestConfig | null = null;
    apiClient.defaults.adapter = async (config): Promise<AxiosResponse> => {
      captured = config;
      return {
        data: { code: 0, message: 'ok', data: { items: [], next_cursor: null } },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    };

    await services.deliveryRequestsApi.list('organization-id');

    expect((captured as unknown as InternalAxiosRequestConfig).url).toBe(
      '/hub/api/v1/organizations/organization-id/delivery-requests',
    );
    expect('update' in services.taskExecutionsApi).toBe(false);
  });

  it('posts a reply to one task node thread', async () => {
    const { apiClient } = await import('./client');
    const services = await import('./services');
    let captured: InternalAxiosRequestConfig | null = null;
    apiClient.defaults.adapter = async (config): Promise<AxiosResponse> => {
      captured = config;
      return { data: { code: 0, message: 'ok', data: {} }, status: 200, statusText: 'OK', headers: {}, config };
    };

    await services.taskCommentsApi.create('request-1', 'n_contract', 'Looks good');

    const request = captured as unknown as InternalAxiosRequestConfig;
    expect(request.method).toBe('post');
    expect(request.url).toBe('/hub/api/v1/delivery-requests/request-1/task-graph/nodes/n_contract/comments');
    expect(JSON.parse(request.data as string)).toEqual({ content: 'Looks good' });
  });

  it('updates request content through the Hub User endpoint with optimistic locking', async () => {
    const { apiClient } = await import('./client');
    const { deliveryRequestsApi } = await import('./services');
    let captured: InternalAxiosRequestConfig | null = null;
    apiClient.defaults.adapter = async (config): Promise<AxiosResponse> => {
      captured = config;
      return {
        data: {
          code: 0,
          message: 'ok',
          data: {
            id: 'request-id',
            organization_id: 'organization-id',
            task_group_id: 'group-id',
            title: 'Renamed',
            description: 'Updated requirement',
            status: 'planning',
            current_version_id: 'version-id',
            published_version_id: 'version-id',
            lock_version: 4,
            user_id: 'user-id',
            created_at: '2026-10-23T00:00:00.000Z',
            updated_at: '2026-10-23T00:00:00.000Z',
          },
        },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    };

    await deliveryRequestsApi.updateContent('request-id', {
      title: 'Renamed',
      description: 'Updated requirement',
      expected_lock_version: 3,
    });

    const request = captured as unknown as InternalAxiosRequestConfig;
    expect(request.method).toBe('patch');
    expect(request.url).toBe('/hub/api/v1/delivery-requests/request-id/content');
    expect(JSON.parse(request.data as string)).toEqual({
      title: 'Renamed',
      description: 'Updated requirement',
      expected_lock_version: 3,
    });
  });

  it('exposes the Hub User nickname, logout, lease and version write contracts', async () => {
    const { profileApi, authApi, deliveryWorkflowApi } = await import('./services');

    expect(profileApi.updateNickname).toBeTypeOf('function');
    expect(authApi.logout).toBeTypeOf('function');
    expect(deliveryWorkflowApi.acquireLease).toBeTypeOf('function');
    expect(deliveryWorkflowApi.renewLease).toBeTypeOf('function');
    expect(deliveryWorkflowApi.releaseLease).toBeTypeOf('function');
    expect(deliveryWorkflowApi.saveVersion).toBeTypeOf('function');
    expect(deliveryWorkflowApi.restoreVersion).toBeTypeOf('function');
  });

  it('lists organization members and invitations under the Hub User namespace', async () => {
    const { apiClient } = await import('./client');
    const services = await import('./services');
    const requests: InternalAxiosRequestConfig[] = [];
    apiClient.defaults.adapter = async (config): Promise<AxiosResponse> => {
      requests.push(config);
      return {
        data: { code: 0, message: 'ok', data: { items: [], next_cursor: null } },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    };

    await services.organizationMembersApi.list('organization-id', { role: 'collaborator' });
    await services.organizationInvitationsApi.list('organization-id');

    expect(requests.map(({ url }) => url)).toEqual([
      '/hub/api/v1/organizations/organization-id/members',
      '/hub/api/v1/organizations/organization-id/invitations',
    ]);
  });

  it('carries the one-time invite token out of create and resend only', async () => {
    const { apiClient } = await import('./client');
    const services = await import('./services');
    const requests: InternalAxiosRequestConfig[] = [];
    apiClient.defaults.adapter = async (config): Promise<AxiosResponse> => {
      requests.push(config);
      return {
        data: {
          code: 0,
          message: 'ok',
          data: { ...invitationView(), invite_token: '0123456789abcdef0123456789abcdef' },
        },
        status: 201,
        statusText: 'Created',
        headers: {},
        config,
      };
    };

    const created = await services.organizationInvitationsApi.create('organization-id', 'alex@corp.com');
    const resent = await services.organizationInvitationsApi.resend('organization-id', 'invitation-id');

    expect(created.invite_token).toBe('0123456789abcdef0123456789abcdef');
    expect(resent.invite_token).toBe('0123456789abcdef0123456789abcdef');
    expect(requests.map(({ url }) => url)).toEqual([
      '/hub/api/v1/organizations/organization-id/invitations',
      '/hub/api/v1/organizations/organization-id/invitations/invitation-id/resend',
    ]);
    expect(JSON.parse(requests[0].data as string)).toEqual({ email: 'alex@corp.com' });
  });

  it('previews an invitation by query token and accepts it by body token', async () => {
    const { apiClient } = await import('./client');
    const services = await import('./services');
    const requests: InternalAxiosRequestConfig[] = [];
    apiClient.defaults.adapter = async (config): Promise<AxiosResponse> => {
      requests.push(config);
      const isPreview = config.method === 'get';
      return {
        data: {
          code: 0,
          message: 'ok',
          data: isPreview
            ? { organization_name: 'Northstar', status: 'pending', expires_at: '2026-10-26T08:00:00.000Z' }
            : { organization_id: 'organization-id', organization_name: 'Northstar', membership: memberView() },
        },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    };

    await services.invitationsApi.preview('0123456789abcdef0123456789abcdef');
    await services.invitationsApi.accept('0123456789abcdef0123456789abcdef');

    expect(requests[0].url).toBe('/hub/api/v1/invitations');
    expect(requests[0].params).toEqual({ token: '0123456789abcdef0123456789abcdef' });
    expect(requests[1].url).toBe('/hub/api/v1/invitations/accept');
    expect(JSON.parse(requests[1].data as string)).toEqual({ token: '0123456789abcdef0123456789abcdef' });
  });

  it('sends password reset traffic to the anonymous User API endpoints', async () => {
    const { apiClient } = await import('./client');
    const { passwordApi } = await import('./services');
    const requests: InternalAxiosRequestConfig[] = [];
    apiClient.defaults.adapter = async (config): Promise<AxiosResponse> => {
      requests.push(config);
      return {
        data: { code: 0, message: 'ok', data: { accepted: true } },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    };

    await passwordApi.forgot({ email: 'alice@example.com' });
    await passwordApi.reset({ token: 'reset-token', password: 'new-secret' });

    expect(JSON.parse(requests[0].data as string)).toEqual({ email: 'alice@example.com' });
    expect(requests.map(({ url }) => url)).toEqual([
      '/user/api/v1/user/password/forgot',
      '/user/api/v1/user/password/reset',
    ]);
    expect(JSON.parse(requests[1].data as string)).toEqual({ token: 'reset-token', password: 'new-secret' });
  });

  it('inspects and decides CLI device authorization through the User API', async () => {
    const { apiClient } = await import('./client');
    const { cliDeviceAuthApi } = await import('./services');
    const requests: InternalAxiosRequestConfig[] = [];
    apiClient.defaults.adapter = async (config): Promise<AxiosResponse> => {
      requests.push(config);
      const isInspect = config.url?.endsWith('/inspect');
      return {
        data: {
          code: 0,
          message: 'ok',
          data: isInspect
            ? {
                client_id: 'wayline-cli',
                device_name: 'Mira’s MacBook',
                requested_at: '2026-10-22T08:00:00.000Z',
                expires_at: '2026-10-22T08:10:00.000Z',
              }
            : { decided: true },
        },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    };

    const inspected = await cliDeviceAuthApi.inspect('WDJN-KQHP');
    const decided = await cliDeviceAuthApi.decide('WDJN-KQHP', 'approve');

    expect(inspected.client_id).toBe('wayline-cli');
    expect(decided.decided).toBe(true);
    expect(requests.map(({ url }) => url)).toEqual([
      '/user/api/v1/user/cli/device-authorizations/inspect',
      '/user/api/v1/user/cli/device-authorizations/decision',
    ]);
    expect(JSON.parse(requests[1].data as string)).toEqual({
      user_code: 'WDJN-KQHP',
      decision: 'approve',
    });
  });

  it('reads service time through Hub User endpoints located by resource id only', async () => {
    const { apiClient } = await import('./client');
    const services = await import('./services');
    const requests: InternalAxiosRequestConfig[] = [];
    apiClient.defaults.adapter = async (config): Promise<AxiosResponse> => {
      requests.push(config);
      return {
        data: { code: 0, message: 'ok', data: { items: [], next_cursor: null } },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    };

    await services.servicePointsApi.account('organization-id');
    await services.servicePointsApi.listEntries('organization-id', { kind: 'task_deduction', limit: 20 });
    await services.servicePointsApi.listEntries('organization-id', { cursor: 'next', kind: undefined });
    await services.servicePointsApi.usage('request-id');
    await services.servicePointsApi.listRequestDeductions('request-id', { limit: 20 });
    await services.servicePointsApi.listNodeDeductions('request-id', 'n_ABCDEF', { cursor: 'next' });

    expect(requests.map(({ method }) => method)).toEqual(['get', 'get', 'get', 'get', 'get', 'get']);
    expect(requests.map(({ url }) => url)).toEqual([
      '/hub/api/v1/organizations/organization-id/service-point-account',
      '/hub/api/v1/organizations/organization-id/service-point-entries',
      '/hub/api/v1/organizations/organization-id/service-point-entries',
      '/hub/api/v1/delivery-requests/request-id/service-point-usage',
      '/hub/api/v1/delivery-requests/request-id/deductions',
      '/hub/api/v1/delivery-requests/request-id/task-graph/nodes/n_ABCDEF/deductions',
    ]);
    expect(requests[1].params).toEqual({ kind: 'task_deduction', limit: 20 });
    expect(requests[2].params).toEqual({ cursor: 'next' });
    expect(requests[0].params).toBeUndefined();
    expect(requests[3].params).toBeUndefined();
    expect(requests[4].params).toEqual({ limit: 20 });
    expect(requests[5].params).toEqual({ cursor: 'next' });
    // 后端按 UUID 定位需求与节点，不再接受 organization_id 查询参数。
    for (const request of requests) expect(request.params ?? {}).not.toHaveProperty('organization_id');
  });

  it('keeps service time read-only for Hub Users', async () => {
    const { servicePointsApi } = await import('./services');

    expect(Object.keys(servicePointsApi).sort()).toEqual([
      'account', 'listEntries', 'listNodeDeductions', 'listRequestDeductions', 'usage',
    ]);
  });
});

function memberView() {
  return {
    membership_id: 'membership-id',
    hub_user_id: 'user-id',
    username: 'Alice',
    role: 'collaborator',
    joined_at: '2026-10-24T08:00:00.000Z',
  };
}

function invitationView() {
  return {
    id: 'invitation-id',
    organization_id: 'organization-id',
    email: 'a***@corp.com',
    role: 'collaborator',
    status: 'pending',
    delivery_status: 'queued',
    delivery_attempts: 0,
    invited_by_hub_user_id: 'user-id',
    invited_by_username: null,
    accepted_by_hub_user_id: null,
    accepted_by_username: null,
    expires_at: '2026-10-26T08:00:00.000Z',
    sent_at: null,
    first_opened_at: null,
    created_at: '2026-10-24T08:00:00.000Z',
    updated_at: '2026-10-24T08:00:00.000Z',
  };
}
