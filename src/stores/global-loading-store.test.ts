import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// The store keeps module-level state (boot, holds), so each test gets a fresh copy.
async function freshStore() {
  vi.resetModules();
  return import('./global-loading-store');
}

describe('global loading holds', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });

  it('keeps the first-load screen up until every hold is released', async () => {
    const store = await freshStore();
    const release = store.holdGlobalLoading();
    const finished = store.finishBootLoading();

    await vi.advanceTimersByTimeAsync(5000);
    expect(store.useGlobalLoadingStore.getState().phase).toBe('loading');

    release();
    await vi.advanceTimersByTimeAsync(2000);
    await finished;
    expect(store.useGlobalLoadingStore.getState()).toMatchObject({ phase: 'idle', boot: false });
  });

  it('raises the screen instantly when a hold starts while the app is idle', async () => {
    const store = await freshStore();
    const booted = store.finishBootLoading();
    await vi.runAllTimersAsync();
    await booted;
    expect(store.useGlobalLoadingStore.getState().phase).toBe('idle');

    const release = store.holdGlobalLoading();
    expect(store.useGlobalLoadingStore.getState()).toMatchObject({ phase: 'loading', instant: true });

    release();
    await vi.runAllTimersAsync();
    expect(store.useGlobalLoadingStore.getState()).toMatchObject({ phase: 'idle', instant: false });
  });

  it('runs the change only after the screen has covered the page', async () => {
    const store = await freshStore();
    const booted = store.finishBootLoading();
    await vi.runAllTimersAsync();
    await booted;

    const change = vi.fn();
    const done = store.runGlobalTransition(change);
    expect(store.useGlobalLoadingStore.getState().phase).toBe('covering');
    expect(change).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(store.globalLoadingTiming.cover);
    expect(change).toHaveBeenCalledOnce();
    await vi.runAllTimersAsync();
    await done;
    expect(store.useGlobalLoadingStore.getState().phase).toBe('idle');
  });
});
