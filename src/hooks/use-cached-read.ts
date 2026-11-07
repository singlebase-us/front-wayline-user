import { useCallback, useEffect, useRef, useSyncExternalStore, type Dispatch, type SetStateAction } from 'react';
import { readCache } from '@/lib/read-cache';

export function useCachedRead<T>(key: string | null, load: () => Promise<T>) {
  const loader = useRef(load);
  useEffect(() => { loader.current = load; });
  const subscribe = useCallback((notify: () => void) => key ? readCache.subscribe(key, notify) : () => undefined, [key]);
  const snapshot = useCallback(() => readCache.read<T>(key ?? ''), [key]);
  const state = useSyncExternalStore(subscribe, snapshot, snapshot);
  useEffect(() => {
    if (key) void readCache.fetch(key, () => loader.current()).catch(() => undefined);
  }, [key]);
  return state;
}

/** Workbench snapshots survive route unmounts and organization switches. */
export function useCachedState<T>(key: string, initial: T): [T, Dispatch<SetStateAction<T>>] {
  const fallback = useRef(initial).current;
  const subscribe = useCallback((notify: () => void) => readCache.subscribe(key, notify), [key]);
  const snapshot = useCallback(() => readCache.read<T>(key).data ?? fallback, [fallback, key]);
  const value = useSyncExternalStore(subscribe, snapshot, snapshot);
  const generation = readCache.generation;
  const set = useCallback<Dispatch<SetStateAction<T>>>((update) => {
    if (generation !== readCache.generation) return;
    const previous = readCache.read<T>(key).data ?? fallback;
    readCache.set(key, typeof update === 'function' ? (update as (previous: T) => T)(previous) : update);
  }, [fallback, generation, key]);
  return [value, set];
}
