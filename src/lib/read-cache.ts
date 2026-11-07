/** Refresh-lifetime cache. Never persisted to storage; empty results are cached too. */
export interface ReadSnapshot<T> {
  data: T | undefined;
  hasData: boolean;
  refreshing: boolean;
  error: unknown;
}

export function sameData(left: unknown, right: unknown): boolean {
  if (Object.is(left, right)) return true;
  if (!left || !right || typeof left !== 'object' || typeof right !== 'object') return false;
  if (Array.isArray(left) !== Array.isArray(right)) return false;
  const a = Object.keys(left), b = Object.keys(right);
  return a.length === b.length && a.every((key) => Object.prototype.hasOwnProperty.call(right, key)
    && sameData((left as Record<string, unknown>)[key], (right as Record<string, unknown>)[key]));
}

const empty: ReadSnapshot<never> = { data: undefined, hasData: false, refreshing: false, error: null };

export class ReadCache {
  private entries = new Map<string, ReadSnapshot<unknown>>();
  private pending = new Map<string, Promise<unknown>>();
  private listeners = new Map<string, Set<() => void>>();
  private revisions = new Map<string, number>();
  generation = 0;

  read<T>(key: string): ReadSnapshot<T> {
    return (this.entries.get(key) ?? empty) as ReadSnapshot<T>;
  }

  subscribe(key: string, listener: () => void): () => void {
    const listeners = this.listeners.get(key) ?? new Set();
    this.listeners.set(key, listeners);
    listeners.add(listener);
    return () => { listeners.delete(listener); if (!listeners.size) this.listeners.delete(key); };
  }

  private publish<T>(key: string, state: ReadSnapshot<T>) {
    this.entries.set(key, state);
    this.listeners.get(key)?.forEach((listener) => listener());
  }

  set<T>(key: string, data: T): T {
    const previous = this.read<T>(key);
    const next = previous.hasData && sameData(previous.data, data) ? previous.data as T : data;
    this.revisions.set(key, (this.revisions.get(key) ?? 0) + 1);
    if (next !== previous.data || !previous.hasData || previous.error || previous.refreshing) {
      this.publish(key, { data: next, hasData: true, refreshing: false, error: null });
    }
    return next;
  }

  fetch<T>(key: string, load: () => Promise<T>): Promise<T> {
    const pending = this.pending.get(key);
    if (pending) return pending as Promise<T>;
    const generation = this.generation;
    const revision = this.revisions.get(key) ?? 0;
    this.publish(key, { ...this.read<T>(key), refreshing: true, error: null });
    const current = () => generation === this.generation && revision === (this.revisions.get(key) ?? 0);
    const request = Promise.resolve().then(load).then((data) => current() ? this.set(key, data) : data,
      (error: unknown) => {
        const status = (error as { status?: number } | null)?.status;
        if (current()) this.publish(key, {
          ...([401, 403, 404].includes(status ?? 0) ? empty : this.read<T>(key)), refreshing: false, error,
        });
        throw error;
      }).finally(() => { if (this.pending.get(key) === request) this.pending.delete(key); });
    this.pending.set(key, request);
    return request;
  }

  clear(): void {
    this.generation += 1;
    this.entries.clear();
    this.pending.clear();
    this.revisions.clear();
    this.listeners.forEach((listeners) => listeners.forEach((listener) => listener()));
  }
}

export const readCache = new ReadCache();
