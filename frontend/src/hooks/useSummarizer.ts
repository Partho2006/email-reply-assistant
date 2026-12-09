import { useCallback, useEffect, useRef, useState } from 'react';
import { streamSummary } from '../llm';
import type { Settings, Status } from '../types';

export function useSummarizer(settings: Settings) {
  const [text, setText] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  const run = useCallback(
    async (email: string) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setText('');
      setError(null);
      setStatus('thinking');
      let raw = '';
      try {
        for await (const chunk of streamSummary(email, settings, controller.signal)) {
          raw += chunk;
          setText(raw);
          setStatus('streaming');
        }
        setStatus('done');
      } catch (e) {
        if (controller.signal.aborted) return;
        setError(e instanceof Error ? e.message : 'Could not summarize this email.');
        setStatus('error');
      }
    },
    [settings],
  );

  const clear = useCallback(() => {
    abortRef.current?.abort();
    setText('');
    setError(null);
    setStatus('idle');
  }, []);

  return { text, status, error, run, clear };
}

export type Summarizer = ReturnType<typeof useSummarizer>;
