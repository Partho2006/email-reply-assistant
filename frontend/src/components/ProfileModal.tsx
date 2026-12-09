import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { SAMPLES_LIMIT } from '../constants';
import type { Profile } from '../types';
import { IconButton } from './ui';

interface Props {
  open: boolean;
  profile: Profile;
  onSave: (profile: Profile) => void;
  onClose: () => void;
}

export function ProfileModal({ open, profile, onSave, onClose }: Props) {
  const [draft, setDraft] = useState(profile);
  useEffect(() => {
    if (open) setDraft(profile);
  }, [open, profile]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  const set = <K extends keyof Profile>(key: K, value: Profile[K]) => setDraft({ ...draft, [key]: value });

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
        aria-label="Writing profile"
        initial={{ opacity: 0, y: 16, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
        className="surface max-h-full w-full max-w-md overflow-y-auto bg-ink-900 p-5 shadow-2xl"
      >
        <div className="mb-1 flex items-center justify-between">
          <h2 className="text-base font-semibold">My writing profile</h2>
          <IconButton label="Close profile" onClick={onClose}>
            <X size={16} />
          </IconButton>
        </div>
        <p className="mb-4 text-[12.5px] leading-relaxed text-slate-400">
          Saved on this device only. It is sent to the AI with each request so emails sound like you and carry your name.
        </p>

        <label className="mb-4 flex cursor-pointer items-center gap-2 text-sm text-slate-200">
          <input type="checkbox" checked={draft.enabled} onChange={(e) => set('enabled', e.target.checked)} className="accent-indigo-500" />
          Write in my style
        </label>

        <div className="flex flex-col gap-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="p-name" className="label">Name</label>
              <input id="p-name" value={draft.name} onChange={(e) => set('name', e.target.value)} className="field" />
            </div>
            <div>
              <label htmlFor="p-role" className="label">Role</label>
              <input id="p-role" value={draft.role} onChange={(e) => set('role', e.target.value)} className="field" />
            </div>
          </div>
          <div>
            <label htmlFor="p-company" className="label">Company</label>
            <input id="p-company" value={draft.company} onChange={(e) => set('company', e.target.value)} className="field" />
          </div>
          <div>
            <label htmlFor="p-sig" className="label">
              Signature <span className="text-slate-500">(optional, replaces the name line)</span>
            </label>
            <textarea id="p-sig" rows={3} value={draft.signature} onChange={(e) => set('signature', e.target.value)} className="field resize-y" />
          </div>
          <div>
            <label htmlFor="p-style" className="label">Style notes</label>
            <input id="p-style" value={draft.styleNotes} onChange={(e) => set('styleNotes', e.target.value)} placeholder="Short sentences, friendly, no exclamation marks" className="field" />
          </div>
          <div>
            <label htmlFor="p-samples" className="label">
              Emails you wrote <span className="text-slate-500">(paste 2 to 5 so the AI learns your voice)</span>
            </label>
            <textarea
              id="p-samples"
              rows={6}
              maxLength={SAMPLES_LIMIT}
              value={draft.samples}
              onChange={(e) => set('samples', e.target.value)}
              placeholder={'Separate emails with a blank line.'}
              className="field resize-y text-[13px] leading-relaxed"
            />
            <p className="mt-1 text-right font-mono text-[11px] text-slate-500">
              {draft.samples.length}/{SAMPLES_LIMIT}
            </p>
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-ghost">Cancel</button>
          <button
            type="button"
            onClick={() => {
              onSave(draft);
              onClose();
            }}
            className="btn-primary !py-2"
          >
            Save profile
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
