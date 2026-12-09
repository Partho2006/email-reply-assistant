import { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, Copy, CopyCheck, MailPlus, Sparkles } from 'lucide-react';
import { formatDraft } from '../lib/draft';
import { isExtension, modKey } from '../lib/env';
import { insertIntoEmail } from '../extension/bridge';
import { copyText, wordCount } from '../lib/utils';
import type { Draft, RefineAction, RefineOptions, Status } from '../types';
import { RefineBar } from './RefineBar';
import { useToast } from './Toast';
import { IconButton, Kbd } from './ui';

interface Props {
  draft: Draft;
  status: Status;
  error: string | null;
  canUndo: boolean;
  onChange: (draft: Draft) => void;
  onRefine: (action: RefineAction, options?: RefineOptions) => void;
  onUndo: () => void;
}

function Skeleton() {
  return (
    <div className="flex flex-col gap-3 p-4" aria-label="Writing your email">
      {[92, 100, 76, 0, 100, 88, 64].map((width, i) =>
        width === 0 ? <div key={i} className="h-2" /> : <div key={i} className="shimmer h-3" style={{ width: `${width}%` }} />,
      )}
    </div>
  );
}

export function OutputCanvas({ draft, status, error, canUndo, onChange, onRefine, onUndo }: Props) {
  const toast = useToast();
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const working = status === 'thinking' || status === 'streaming';
  const hasContent = Boolean(draft.body || draft.subject);

  useEffect(() => {
    const el = bodyRef.current;
    if (el && status === 'streaming') el.scrollTop = el.scrollHeight;
  }, [draft.body, status]);

  const copy = async (text: string, label: string) => {
    toast((await copyText(text)) ? `${label} copied to clipboard` : 'Copy failed. Select the text and copy manually.', 'success');
  };

  const insert = async () => {
    const ok = await insertIntoEmail(draft.subject, draft.body);
    if (ok) toast('Inserted into your email');
    else toast('No compose window found. Open a new message in Gmail or Outlook first.', 'error');
  };

  if (!hasContent && status === 'idle' && !error) {
    return (
      <div className="surface grid h-full min-h-[320px] place-items-center p-8 text-center">
        <div className="max-w-xs">
          <div className="mx-auto mb-4 grid h-11 w-11 place-items-center rounded-xl border border-white/10 bg-white/[0.04] text-indigo-300">
            <Sparkles size={18} />
          </div>
          <p className="text-sm font-medium text-slate-200">Your draft appears here</p>
          <p className="mt-1.5 text-[13px] leading-relaxed text-slate-400">
            Add a few notes, pick a tone, then press <Kbd>{modKey}</Kbd> <Kbd>↵</Kbd>. You can edit anything before sending.
          </p>
        </div>
      </div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex h-full min-h-0 flex-col gap-3">
      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-lg border border-rose-400/25 bg-rose-500/10 px-3 py-2.5 text-[13px] text-rose-200">
          <AlertCircle size={15} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="surface glow flex items-center gap-2 px-3 py-1.5">
        <label htmlFor="subject" className="shrink-0 font-mono text-[11px] text-slate-500">
          Subject
        </label>
        <input
          id="subject"
          value={draft.subject}
          onChange={(e) => onChange({ ...draft, subject: e.target.value })}
          placeholder={working ? 'Writing…' : 'Subject line'}
          className="min-w-0 flex-1 bg-transparent py-1.5 text-sm font-medium text-slate-50 outline-none placeholder:text-slate-500"
        />
        <IconButton label="Copy subject line" disabled={!draft.subject} onClick={() => copy(draft.subject, 'Subject')}>
          <Copy size={14} />
        </IconButton>
      </div>

      <div className="surface glow relative flex min-h-[240px] flex-1 flex-col overflow-hidden">
        {status === 'thinking' && !draft.body ? (
          <Skeleton />
        ) : (
          <textarea
            ref={bodyRef}
            value={draft.body}
            onChange={(e) => onChange({ ...draft, body: e.target.value })}
            aria-label="Email body"
            spellCheck
            className="min-h-0 flex-1 resize-none bg-transparent p-4 text-[14px] leading-[1.7] text-slate-100 outline-none"
          />
        )}
        <div className="flex items-center justify-between border-t border-white/[0.06] px-3 py-1.5 text-[11px] text-slate-500">
          <span className="font-mono">{wordCount(draft.body)} words</span>
          {working && (
            <span className="flex items-center gap-1.5 text-indigo-300">
              <span className="h-1.5 w-1.5 animate-caret rounded-full bg-indigo-400" />
              {status === 'thinking' ? 'Thinking…' : 'Writing…'}
            </span>
          )}
        </div>
      </div>

      <RefineBar disabled={working || !draft.body} canUndo={canUndo} onRefine={onRefine} onUndo={onUndo} />

      <div className="flex gap-2">
        <button type="button" disabled={working || !draft.body} onClick={() => copy(formatDraft(draft), 'Email')} className="btn-ghost flex-1">
          <CopyCheck size={14} /> Copy email
        </button>
        {isExtension && (
          <button type="button" disabled={working || !draft.body} onClick={insert} className="btn-primary flex-1 !py-2 !text-[13px]">
            <MailPlus size={14} /> Insert into email
          </button>
        )}
      </div>
    </motion.div>
  );
}
