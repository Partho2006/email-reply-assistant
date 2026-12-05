import { useLayoutEffect, type RefObject } from 'react';

export function useAutosize(ref: RefObject<HTMLTextAreaElement>, value: string, maxHeight: number): void {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, maxHeight)}px`;
    el.style.overflowY = el.scrollHeight > maxHeight ? 'auto' : 'hidden';
  }, [ref, value, maxHeight]);
}
