import { create } from 'zustand';

/**
 * Full-screen Wayline loading screen shared by the first page load and by
 * app-wide changes (language, organization). Content underneath is only
 * swapped while the screen fully covers it.
 */
export type GlobalLoadingPhase = 'idle' | 'covering' | 'loading' | 'complete' | 'leaving';

export const globalLoadingTiming = {
  cover: 420,
  minLoading: 1250,
  complete: 450,
  leave: 500,
} as const;

interface GlobalLoadingState {
  phase: GlobalLoadingPhase;
  /** True while the screen is covering the very first render. */
  boot: boolean;
}

export const useGlobalLoadingStore = create<GlobalLoadingState>(() => ({ phase: 'loading', boot: true }));

const bootStartedAt = typeof performance === 'undefined' ? 0 : performance.now();
let bootFinishing = false;
let transitionRunning = false;

function reducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, reducedMotion() ? 0 : ms));
}

function setPhase(phase: GlobalLoadingPhase) {
  useGlobalLoadingStore.setState({ phase });
}

async function reveal() {
  setPhase('complete');
  await wait(globalLoadingTiming.complete);
  setPhase('leaving');
  await wait(globalLoadingTiming.leave);
  useGlobalLoadingStore.setState({ phase: 'idle', boot: false });
}

/** Ends the first-load screen once the app knows what to render. Safe to call repeatedly. */
export async function finishBootLoading(): Promise<void> {
  if (bootFinishing || !useGlobalLoadingStore.getState().boot) return;
  bootFinishing = true;
  const elapsed = performance.now() - bootStartedAt;
  await wait(Math.max(0, globalLoadingTiming.minLoading - elapsed));
  await reveal();
}

/**
 * Covers the app, runs `change`, then uncovers it. Use for changes that
 * affect every screen at once. Nested or concurrent calls just run `change`.
 */
export async function runGlobalTransition<T>(change: () => Promise<T> | T): Promise<T> {
  if (transitionRunning || useGlobalLoadingStore.getState().boot) return change();
  transitionRunning = true;
  try {
    setPhase('covering');
    await wait(globalLoadingTiming.cover);
    setPhase('loading');
    const [result] = await Promise.all([Promise.resolve().then(change), wait(globalLoadingTiming.minLoading)]);
    await reveal();
    return result;
  } catch (error) {
    setPhase('leaving');
    await wait(globalLoadingTiming.leave);
    setPhase('idle');
    throw error;
  } finally {
    transitionRunning = false;
  }
}
