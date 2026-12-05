import { useCallback, useEffect, useRef, useState } from 'react';
import { EMPTY_DRAFT, finalizeDraft, parseDraft } from '../lib/draft';
import { streamEmail, type LLMRequest } from '../llm';
import type { Draft, Settings, Status } from '../types';

export function useGenerator(settings: Settings) {
  const [draft, setDraft] = useState<Draft>(EMPTY_DRAFT);
  const [previous, setPrevious] = useState<Draft | null>(null);
  const [status, setStatus] = useState<Status>('idle');
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  const run = useCallback(
    async (request: LLMRequest): Promise<Draft | null> => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setError(null);
      setStatus('thinking');
      setPrevious(request.kind === 'refine' ? request.draft : null);
      if (request.kind === 'generate') setDraft(EMPTY_DRAFT);

      const restore = () => {
        if (request.kind === 'refine') {
          setDraft(request.draft);
          setPrevious(null);
        }
      };

      let raw = '';
      try {
        for await (const chunk of streamEmail(request, settings, controller.signal)) {
          raw += chunk;
          setDraft(parseDraft(raw));
          setStatus('streaming');
        }
        const final = finalizeDraft(raw);
        if (!final.body) throw new Error('The model returned an empty response. Try again.');
        setDraft(final);
        setStatus('done');
        return final;
      } catch (e) {
        if (controller.signal.aborted) {
          restore();
          setStatus(request.kind === 'generate' && raw ? 'done' : 'idle');
          return null;
        }
        restore();
        setError(e instanceof Error ? e.message : 'Something went wrong.');
        setStatus('error');
        return null;
      }
    },
    [settings],
  );

  const stop = useCallback(() => abortRef.current?.abort(), []);

  const undo = useCallback(() => {
    if (!previous) return;
    setDraft(previous);
    setPrevious(null);
  }, [previous]);

  const load = useCallback((next: Draft) => {
    abortRef.current?.abort();
    setDraft(next);
    setPrevious(null);
    setError(null);
    setStatus(next.body ? 'done' : 'idle');
  }, []);

  return { draft, setDraft, status, error, canUndo: previous !== null, run, stop, undo, load };
}
