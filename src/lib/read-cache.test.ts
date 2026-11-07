import { describe, expect, it, vi } from 'vitest';
import { ReadCache, sameData } from './read-cache';

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => { resolve = done; });
  return { promise, resolve };
}

describe('refresh-lifetime read cache', () => {
  it('keeps the last result visible during revalidation and preserves references when unchanged', async () => {
    const cache = new ReadCache();
    const original = cache.set('account:a', { balance: 20, nodes: [] });
    const next = deferred<typeof original>();
    const request = cache.fetch('account:a', () => next.promise);
    expect(cache.read('account:a')).toMatchObject({ data: original, hasData: true, refreshing: true });
    next.resolve({ nodes: [], balance: 20 });
    expect(await request).toBe(original);
    expect(cache.read('account:a').data).toBe(original);
    expect(cache.read('account:a').refreshing).toBe(false);
  });

  it('caches empty lists as completed results and still fetches again on the next visit', async () => {
    const cache = new ReadCache();
    const load = vi.fn().mockResolvedValue([]);
    await cache.fetch('comments:empty', load);
    expect(cache.read('comments:empty').hasData).toBe(true);
    await cache.fetch('comments:empty', load);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('deduplicates concurrent reads and replaces changed results', async () => {
    const cache = new ReadCache();
    cache.set('a', ['old']);
    const next = deferred<string[]>();
    const load = vi.fn(() => next.promise);
    const a = cache.fetch('a', load), b = cache.fetch('a', load);
    expect(a).toBe(b);
    next.resolve(['new']);
    await a;
    expect(load).toHaveBeenCalledTimes(1);
    expect(cache.read('a').data).toEqual(['new']);
  });

  it('retains cached content after a transient refresh failure', async () => {
    const cache = new ReadCache();
    cache.set('a', { title: 'last good result' });
    await expect(cache.fetch('a', () => Promise.reject(new Error('offline')))).rejects.toThrow('offline');
    expect(cache.read('a')).toMatchObject({ data: { title: 'last good result' }, hasData: true, refreshing: false });
  });

  it.each([401, 403, 404])('discards data when access is lost or the resource disappears (%s)', async (status) => {
    const cache = new ReadCache();
    cache.set('a', ['private']);
    await expect(cache.fetch('a', () => Promise.reject({ status }))).rejects.toEqual({ status });
    expect(cache.read('a').hasData).toBe(false);
  });

  it('isolates accounts, organizations, resources and filters', () => {
    const cache = new ReadCache();
    const keys = [['user-a', 'org-a', 'ledger', 'all'], ['user-b', 'org-a', 'ledger', 'all'],
      ['user-a', 'org-b', 'ledger', 'all'], ['user-a', 'org-a', 'usage', 'all'], ['user-a', 'org-a', 'ledger', 'credit']].map((parts) => JSON.stringify(parts));
    keys.forEach((key, index) => cache.set(key, index));
    keys.forEach((key, index) => expect(cache.read(key).data).toBe(index));
  });

  it('does not repopulate a cleared session from an old pending request', async () => {
    const cache = new ReadCache();
    const old = deferred<string>();
    const request = cache.fetch('a', () => old.promise);
    cache.clear();
    await cache.fetch('a', async () => 'new session');
    old.resolve('old session');
    await request;
    expect(cache.read('a').data).toBe('new session');
    expect(new ReadCache().read('a').hasData).toBe(false);
  });

  it('does not overwrite a local mutation with an older request', async () => {
    const cache = new ReadCache();
    const old = deferred<number>();
    const request = cache.fetch('a', () => old.promise);
    cache.set('a', 2);
    old.resolve(1);
    await request;
    expect(cache.read('a').data).toBe(2);
  });

  it('compares nested values without treating property order as a data change', () => {
    expect(sameData({ a: [{ x: 1, y: null }], b: 2 }, { b: 2, a: [{ y: null, x: 1 }] })).toBe(true);
    expect(sameData([1, 2], [2, 1])).toBe(false);
    expect(sameData([], {})).toBe(false);
  });
});
