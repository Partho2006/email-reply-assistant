import { useCallback, useEffect, useState } from 'react';
import { backendEndpoint } from '../llm/backend';
import type { Settings } from '../types';

export type BackendStatus = 'checking' | 'ready' | 'no-key' | 'offline' | 'demo';

/** Pings /api/health so the UI can say plainly whether the AI backend is usable. */
export function useBackendStatus(settings: Settings): { status: BackendStatus; model: string; refresh: () => void } {
  const [status, setStatus] = useState<BackendStatus>('checking');
  const [model, setModel] = useState('');
  const [tick, setTick] = useState(0);

  const refresh = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    if (settings.provider === 'mock') {
      setStatus('demo');
      return;
    }
    const controller = new AbortController();
    setStatus('checking');
    fetch(backendEndpoint(settings.backendUrl, '/api/health'), { signal: controller.signal })
      .then((res) => res.json() as Promise<{ serverKeyConfigured?: boolean; model?: string }>)
      .then((json) => {
        setModel(json.model ?? '');
        setStatus(json.serverKeyConfigured ? 'ready' : 'no-key');
      })
      .catch(() => {
        if (!controller.signal.aborted) setStatus('offline');
      });
    return () => controller.abort();
  }, [settings.provider, settings.backendUrl, tick]);

  return { status, model, refresh };
}
