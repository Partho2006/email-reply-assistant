import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { readKey, writeKey } from '../lib/storage';

/** useState that hydrates from, and saves to, localStorage (web) or chrome.storage.local (extension). */
export function usePersisted<T>(key: string, initial: T): readonly [T, Dispatch<SetStateAction<T>>, boolean] {
  const [value, setValue] = useState<T>(initial);
  const [ready, setReady] = useState(false);
  const skipFirstWrite = useRef(true);
  const initialRef = useRef(initial);

  useEffect(() => {
    let alive = true;
    void readKey<T>(key, initialRef.current).then((stored) => {
      if (!alive) return;
      setValue(stored);
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, [key]);

  useEffect(() => {
    if (!ready) return;
    if (skipFirstWrite.current) {
      skipFirstWrite.current = false;
      return;
    }
    void writeKey(key, value);
  }, [key, value, ready]);

  return [value, setValue, ready] as const;
}
