import { useCallback, useEffect, useRef, useState } from 'react';
import {
  appendUniqueById,
  type CursorList,
  type ServicePointAccount,
  type ServicePointDeduction,
  type ServicePointEntry,
  type ServicePointEntryKind,
  type ServicePointUsage,
} from '@/domain/service-points';
import { servicePointsApi } from '@/lib/api/services';
import {
  mapCursorPage,
  mapServicePointAccount,
  mapServicePointDeduction,
  mapServicePointEntry,
  mapServicePointUsage,
} from '@/lib/api/mappers';

/**
 * 服务工时是组织设置页和需求详情页各自的只读视图，且流水需要按需翻页，
 * 因此不放进 WorkbenchProvider 的全局状态；切换组织或需求时按 key 重新加载。
 */
export type ServicePointLoadStatus = 'loading' | 'ready' | 'error';

const pageSize = 20;

export interface KeyedResource<T> {
  data: T | null;
  status: ServicePointLoadStatus;
  error: unknown;
}

function useKeyedResource<T>(key: string | null, load: () => Promise<T>): KeyedResource<T> {
  const loadRef = useRef(load);
  const [state, setState] = useState<KeyedResource<T> & { key: string | null }>({ key: null, data: null, status: 'loading', error: null });
  useEffect(() => { loadRef.current = load; });
  useEffect(() => {
    if (key === null) return;
    let active = true;
    setState({ key, data: null, status: 'loading', error: null });
    loadRef.current()
      .then((data) => { if (active) setState({ key, data, status: 'ready', error: null }); })
      .catch((error: unknown) => { if (active) setState({ key, data: null, status: 'error', error }); });
    return () => { active = false; };
  }, [key]);
  // key 变化后、effect 生效前的那一次渲染不能露出上一个组织或需求的数据。
  return state.key === key ? state : { data: null, status: 'loading', error: null };
}

export interface CursorFeed<T> {
  items: T[];
  status: ServicePointLoadStatus;
  error: unknown;
  hasMore: boolean;
  loadingMore: boolean;
  /** 失败时 reject，由页面决定如何提示；已加载的条目保持不变。 */
  loadMore: () => Promise<void>;
}

interface CursorFeedState<T> {
  key: string | null;
  items: T[];
  nextCursor: string | null;
  status: ServicePointLoadStatus;
  error: unknown;
  loadingMore: boolean;
}

function useCursorFeed<T extends { id: string }>(
  key: string | null,
  fetchPage: (cursor: string | undefined) => Promise<CursorList<T>>,
): CursorFeed<T> {
  const fetchRef = useRef(fetchPage);
  const generation = useRef(0);
  const [state, setState] = useState<CursorFeedState<T>>({
    key: null, items: [], nextCursor: null, status: 'loading', error: null, loadingMore: false,
  });
  useEffect(() => { fetchRef.current = fetchPage; });
  useEffect(() => {
    if (key === null) return;
    const current = ++generation.current;
    setState({ key, items: [], nextCursor: null, status: 'loading', error: null, loadingMore: false });
    fetchRef.current(undefined)
      .then((page) => {
        if (generation.current !== current) return;
        setState({ key, items: page.items, nextCursor: page.nextCursor, status: 'ready', error: null, loadingMore: false });
      })
      .catch((error: unknown) => {
        if (generation.current !== current) return;
        setState({ key, items: [], nextCursor: null, status: 'error', error, loadingMore: false });
      });
  }, [key]);

  const { nextCursor, loadingMore } = state;
  const loadMore = useCallback(async () => {
    if (!nextCursor || loadingMore) return;
    const current = generation.current;
    setState((previous) => ({ ...previous, loadingMore: true }));
    try {
      const page = await fetchRef.current(nextCursor);
      if (generation.current !== current) return;
      setState((previous) => ({
        ...previous,
        items: appendUniqueById(previous.items, page.items),
        nextCursor: page.nextCursor,
        loadingMore: false,
      }));
    } catch (error) {
      if (generation.current === current) setState((previous) => ({ ...previous, loadingMore: false }));
      throw error;
    }
  }, [loadingMore, nextCursor]);

  if (state.key !== key) {
    return { items: [], status: 'loading', error: null, hasMore: false, loadingMore: false, loadMore };
  }
  return {
    items: state.items,
    status: state.status,
    error: state.error,
    hasMore: state.nextCursor !== null,
    loadingMore: state.loadingMore,
    loadMore,
  };
}

export function useServicePointAccount(organizationId: string | null): KeyedResource<ServicePointAccount> {
  return useKeyedResource(organizationId || null, async () =>
    mapServicePointAccount(await servicePointsApi.account(organizationId ?? '')));
}

export function useServicePointLedger(
  organizationId: string | null,
  kind: ServicePointEntryKind | 'all',
): CursorFeed<ServicePointEntry> {
  return useCursorFeed(organizationId ? `${organizationId}:${kind}` : null, async (cursor) =>
    mapCursorPage(
      await servicePointsApi.listEntries(organizationId ?? '', {
        limit: pageSize,
        cursor,
        kind: kind === 'all' ? undefined : kind,
      }),
      mapServicePointEntry,
    ));
}

export function useServicePointUsage(requestId: string | null): KeyedResource<ServicePointUsage> {
  return useKeyedResource(requestId || null, async () =>
    mapServicePointUsage(await servicePointsApi.usage(requestId ?? '')));
}

/** `nodeRef` 为 null 时列出整个需求的扣费记录，否则只看单个任务。 */
export function useServicePointDeductions(
  requestId: string | null,
  nodeRef: string | null,
): CursorFeed<ServicePointDeduction> {
  return useCursorFeed(requestId ? `${requestId}:${nodeRef ?? '*'}` : null, async (cursor) => {
    const query = { limit: pageSize, cursor };
    const page = nodeRef
      ? await servicePointsApi.listNodeDeductions(requestId ?? '', nodeRef, query)
      : await servicePointsApi.listRequestDeductions(requestId ?? '', query);
    return mapCursorPage(page, mapServicePointDeduction);
  });
}
