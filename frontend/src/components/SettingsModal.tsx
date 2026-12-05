import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { backendEndpoint } from '../llm/backend';
import type { Provider, Settings } from '../types';
import { useToast } from './Toast';
import { IconButton, Segmented, Spinner } from './ui';

interface Props {
  open: boolean;
  settings: Settings;
  onSave: (settings: Settings) => void;
  onClose: () => void;
}

const PROVIDERS: { id: Provider; label: string }[] = [
  { id: 'backend', label: 'AI (backend)' },
  { id: 'mock', label: 'Demo' },
];

export function SettingsModal({ open, settings, onSave, onClose }: Props) {
  const toast = useToast();
  const [draft, setDraft] = useState(settings);
  const [testing, setTesting] = useState(false);

  useEffect(() => {
    if (open) setDraft(settings);
  }, [open, settings]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const testBackend = async () => {
    setTesting(true);
    try {
      const res = await fetch(backendEndpoint(draft.backendUrl, '/api/health'));
      const json = (await res.json()) as { serverKeyConfigured?: boolean; model?: string };
      if (json.serverKeyConfigured) toast(`Backend ready (model: ${json.model ?? 'default'})`);
      else toast('Backend is running but has no API key. Add GEMINI_API_KEY to backend/.env and restart it.', 'error');
    } catch {
      toast(`Cannot reach ${draft.backendUrl}. Is the backend running?`, 'error');
    } finally {
      setTesting(false);
    }
  };

  const save = () => {
    onSave({ ...draft, backendUrl: draft.backendUrl.trim() || 'http://localhost:8080' });
    onClose();
  };

  if (!open) return null;

  return (
    <motion.div
      className="fixed inset-0 z-50 grid place-items-center bg-black/60 p-4 backdrop-blur-sm"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        role="dialog"
        aria-modal="true"
        aria-label="Settings"
        initial={{ opacity: 0, y: 16, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
        className="surface max-h-full w-full max-w-md overflow-y-auto bg-ink-900 p-5 shadow-2xl"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold">Settings</h2>
          <IconButton label="Close settings" onClick={onClose}>
            <X size={16} />
          </IconButton>
        </div>

        <span className="label">Mode</span>
        <Segmented name="provider" value={draft.provider} options={PROVIDERS} onChange={(provider) => setDraft({ ...draft, provider })} />

        {draft.provider === 'backend' ? (
          <div className="mt-4 flex flex-col gap-3">
            <p className="text-[12.5px] leading-relaxed text-slate-400">
              Emails are written by Gemini through your Java backend. The API key and model live in{' '}
              <code className="font-mono text-slate-300">backend/.env</code> and are never entered or stored in the browser.
            </p>
            <div>
              <label htmlFor="backend-url" className="label">Backend URL</label>
              <div className="flex gap-2">
                <input id="backend-url" value={draft.backendUrl} onChange={(e) => setDraft({ ...draft, backendUrl: e.target.value })} className="field font-mono text-[13px]" />
                <button type="button" onClick={testBackend} disabled={testing} className="btn-ghost shrink-0">
                  {testing ? <Spinner size={13} /> : 'Test'}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <p className="mt-3 text-[12.5px] leading-relaxed text-slate-400">
            Demo mode produces template text, not real AI. It is only for trying the interface without the backend.
          </p>
        )}

        <div className="mt-6 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-ghost">Cancel</button>
          <button type="button" onClick={save} className="btn-primary !py-2">Save</button>
        </div>
      </motion.div>
    </motion.div>
  );
}
