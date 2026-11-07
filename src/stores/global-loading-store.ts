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
  /** Raised without the fade-in (a hold appeared while the app was idle). */
  instant: boolean;
}

export const useGlobalLoadingStore = create<GlobalLoadingState>(() => ({ phase: 'loading', boot: true, instant: false }));

const bootStartedAt = typeof performance === 'undefined' ? 0 : performance.now();
let bootFinishing = false;
let transitionRunning = false;

/** Holds keep the screen up (e.g. while the session or organizations resolve). */
let holds = 0;
let holdWaiters: Array<() => void> = [];
function noHolds(): Promise<void> {
  return holds === 0 ? Promise.resolve() : new Promise((resolve) => holdWaiters.push(resolve));
}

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
  useGlobalLoadingStore.setState({ phase: 'idle', boot: false, instant: false });
}

/** Ends the first-load screen once the app knows what to render. Safe to call repeatedly. */
export async function finishBootLoading(): Promise<void> {
  if (bootFinishing || !useGlobalLoadingStore.getState().boot) return;
  bootFinishing = true;
  const elapsed = performance.now() - bootStartedAt;
  await wait(Math.max(0, globalLoadingTiming.minLoading - elapsed));
  await noHolds();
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
    await noHolds();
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

/** Raised by a hold: appears at once (the page underneath may already be empty) and leaves when released. */
async function coverWhileHeld() {
  transitionRunning = true;
  try {
    useGlobalLoadingStore.setState({ phase: 'loading', instant: true });
    await wait(globalLoadingTiming.minLoading);
    await noHolds();
    await reveal();
  } finally {
    transitionRunning = false;
  }
}

/**
 * Keeps the loading screen up until the returned release is called, raising it
 * first if it is down. Use for app-level waits (session, organizations, OAuth
 * completion) so they never show a spinner. Releasing twice is harmless.
 */
export function holdGlobalLoading(): () => void {
  holds += 1;
  const { phase, boot } = useGlobalLoadingStore.getState();
  if (!boot && phase === 'idle' && !transitionRunning) void coverWhileHeld();
  let released = false;
  return () => {
    if (released) return;
    released = true;
    holds -= 1;
    if (holds === 0) {
      const waiters = holdWaiters;
      holdWaiters = [];
      waiters.forEach((resolve) => resolve());
    }
  };
}
