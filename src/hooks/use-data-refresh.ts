import { useLayoutEffect, useRef } from 'react';
import { sameData } from '@/lib/read-cache';

/** Reveal only changed server content; revisiting an unchanged snapshot stays still. */
export function useDataRefresh<T extends HTMLElement>(data: unknown, identity: string) {
  const element = useRef<T>(null);
  const previous = useRef({ data, identity });
  useLayoutEffect(() => {
    const before = previous.current;
    previous.current = { data, identity };
    if (before.identity !== identity || before.data == null || data == null || sameData(before.data, data)) return;
    const node = element.current;
    if (!node || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    node.style.setProperty('--refresh-display', getComputedStyle(node).display);
    node.classList.add('t-text-swap', 'wl-refresh-region', 'is-enter-start');
    void node.offsetHeight;
    node.classList.remove('is-enter-start');
  }, [data, identity]);
  return element;
}
