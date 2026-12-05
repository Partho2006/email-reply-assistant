import { useEffect, useState } from 'react';
import { isExtension } from '../lib/env';

/** Compact (tabbed, single column) in the extension or on narrow screens. */
export function useCompact(): boolean {
  const [width, setWidth] = useState(() => window.innerWidth);
  useEffect(() => {
    const onResize = () => setWidth(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return isExtension || width < 960;
}
