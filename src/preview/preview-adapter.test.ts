import axios from 'axios';
import { describe, expect, it } from 'vitest';
import { previewAdapter } from './preview-adapter';

describe('offline UI preview boundary', () => {
  const client = axios.create({ adapter: previewAdapter });
  it('returns local service-time data without needing a server', async () => {
    const response = await client.get('/hub/api/v1/delivery-requests/request-checkout/service-point-usage');
    expect(response.data.data.nodes).toHaveLength(4);
    expect(response.data.data.totals.estimated_minutes).toBe(1260);
  });
  it('rejects real mutations and unknown reads instead of falling back to a network adapter', async () => {
    await expect(client.post('/hub/api/v1/organizations', { name: 'Preview' })).rejects.toMatchObject({ code: 'UI_PREVIEW' });
    await expect(client.get('/user/api/v1/user/me')).rejects.toMatchObject({ code: 'UI_PREVIEW' });
  });
});
