import { useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BookmarkPlus, Download, FileText, Paperclip, Reply, ScanText, Square, Wand2, X, Zap } from 'lucide-react';
import { LENGTHS, RECIPIENT_SUGGESTIONS, REPLY_INTENTS, STARTER_TEMPLATES, TONES } from '../constants';
import { useAutosize } from '../hooks/useAutosize';
import type { Summarizer } from '../hooks/useSummarizer';
import { readAttachment } from '../lib/files';
import { isExtension, modKey } from '../lib/env';
import { readCurrentThread } from '../extension/bridge';
import type { Attachment, ComposeInputs, Length, Template, Tone } from '../types';
import { useToast } from './Toast';
import { SummaryCard } from './SummaryCard';
import { Kbd, Pill, Segmented, Spinner } from './ui';
import { VoiceButton } from './VoiceButton';

interface Props {
  inputs: ComposeInputs;
  busy: boolean;
  onChange: (next: ComposeInputs) => void;
  onGenerate: () => void;
  onStop: () => void;
  onSaveTemplate: (name: string) => void;
  templates: Template[];
  autoWrite: boolean;
  onAutoWrite: (value: boolean) => void;
  attachment: Attachment | null;
  onAttachment: (attachment: Attachment | null) => void;
  summarizer: Summarizer;
  onVoiceDone: (text: string) => void;
  onSmartReply: (instruction: string) => void;
  onInstantReply: () => void;
  onQuickTemplate: (template: { tone: Tone; length: Length; context: string }) => void;
}

export function InputStudio({
  inputs,
  busy,
  onChange,
  onGenerate,
  onStop,
  onSaveTemplate,
  templates,
  autoWrite,
  onAutoWrite,
  attachment,
  onAttachment,
  summarizer,
  onVoiceDone,
  onSmartReply,
  onInstantReply,
  onQuickTemplate,
}: Props) {
  const toast = useToast();
  const textRef = useRef<HTMLTextAreaElement>(null);
  const [grabbing, setGrabbing] = useState(false);
  const [naming, setNaming] = useState(false);
  const [templateName, setTemplateName] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  useAutosize(textRef, inputs.context, 280);

  const set = <K extends keyof ComposeInputs>(key: K, value: ComposeInputs[K]) => onChange({ ...inputs, [key]: value });

  const grabThread = async () => {
    setGrabbing(true);
    try {
      const text = await readCurrentThread();
      if (!text.trim()) {
        toast('No email text found. Open a message or select some text first.', 'info');
        return;
      }
      onChange({ ...inputs, mode: 'reply', emailToReply: text });
      toast('Thread captured');
      textRef.current?.focus();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not read this tab.', 'error');
    } finally {
      setGrabbing(false);
    }
  };

  const saveTemplate = () => {
    if (!templateName.trim()) return;
    onSaveTemplate(templateName.trim());
    setTemplateName('');
    setNaming(false);
  };

  const replyMode = inputs.mode === 'reply';
  const summarizing = summarizer.status === 'thinking' || summarizer.status === 'streaming';

  const pickFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      onAttachment(await readAttachment(file));
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not read that file.', 'error');
    }
    if (fileRef.current) fileRef.current.value = '';
  };

  const quickChips = [
    ...templates.slice(0, 4).map((t) => ({ id: t.id, name: t.name, tone: t.inputs.tone, length: t.inputs.length, context: t.inputs.context })),
    ...STARTER_TEMPLATES,
  ];

  return (
    <div className="flex flex-col gap-5">
      {isExtension && (
        <button type="button" onClick={onInstantReply} disabled={busy} className="btn-primary !py-2.5">
          <Zap size={15} /> Instant reply to open email
        </button>
      )}

      <section>
        <span className="label">What are you writing?</span>
        <div className="flex rounded-lg border border-white/[0.08] bg-black/25 p-0.5">
          <button
            type="button"
            aria-pressed={!replyMode}
            onClick={() => set('mode', 'compose')}
            className={`flex-1 rounded-md px-3 py-2 text-[12.5px] font-medium transition-colors ${!replyMode ? 'bg-white/[0.1] text-slate-50' : 'text-slate-400 hover:text-slate-200'}`}
          >
            New email
          </button>
          <button
            type="button"
            aria-pressed={replyMode}
            onClick={() => set('mode', 'reply')}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-md px-3 py-2 text-[12.5px] font-medium transition-colors ${replyMode ? 'bg-white/[0.1] text-slate-50' : 'text-slate-400 hover:text-slate-200'}`}
          >
            <Reply size={13} /> Reply to email
          </button>
        </div>
      </section>

      <section>
        <div className="mb-1.5 flex items-center justify-between">
          <label htmlFor={replyMode ? 'email-to-reply' : 'context'} className="text-xs font-medium text-slate-400">
            {replyMode ? 'Email you received' : 'What do you want to say?'}
          </label>
          {isExtension && (
            <button
              type="button"
              onClick={grabThread}
              disabled={grabbing}
              className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-indigo-300 transition hover:bg-indigo-400/10 disabled:opacity-50"
            >
              {grabbing ? <Spinner size={12} /> : <Download size={12} />}
              Read current thread
            </button>
          )}
        </div>
        <div className="glow rounded-lg">
          <textarea
            id={replyMode ? 'email-to-reply' : 'context'}
            ref={textRef}
            value={replyMode ? inputs.emailToReply : inputs.context}
            onChange={(e) => set(replyMode ? 'emailToReply' : 'context', e.target.value)}
            placeholder={
              replyMode
                ? 'Paste the email you received here, or use “Read current thread” in Gmail or Outlook.'
                : 'Add rough thoughts or bullet points.\n\n- Can\'t make Thursday\'s review\n- Propose Monday 10am instead'
            }
            rows={5}
            className="field min-h-[128px] resize-none leading-relaxed"
          />
        </div>
      </section>

      {!replyMode && (
        <>
          <section>
            <span className="label">Quick templates</span>
            <div className="flex flex-wrap gap-1.5">
              {quickChips.map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => onQuickTemplate(chip)}
                  className="rounded-md border border-white/[0.08] px-2.5 py-1 text-[12px] text-slate-300 transition hover:border-electric/60 hover:text-slate-50"
                >
                  {chip.name}
                </button>
              ))}
            </div>
          </section>

          <section className="flex flex-col gap-3">
            <VoiceButton onDone={onVoiceDone} autoWrite={autoWrite} onAutoWrite={onAutoWrite} autoLabel="Write when I stop" />
            {!isExtension && (
              <div>
                <input ref={fileRef} type="file" accept=".pdf,.png,.jpg,.jpeg,.webp,.txt,.md,.csv" className="hidden" onChange={(e) => void pickFile(e.target.files?.[0])} />
                {attachment ? (
                  <div className="surface flex items-center gap-2 px-3 py-2 text-[13px]">
                    <FileText size={14} className="shrink-0 text-indigo-300" />
                    <span className="min-w-0 flex-1 truncate text-slate-100">{attachment.name}</span>
                    <button type="button" aria-label="Remove document" onClick={() => onAttachment(null)} className="text-slate-500 hover:text-slate-100">
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <button type="button" onClick={() => fileRef.current?.click()} className="btn-ghost w-full">
                    <Paperclip size={13} /> Turn a document into an email (PDF, image, text)
                  </button>
                )}
              </div>
            )}
          </section>
        </>
      )}

      {replyMode && (
        <section className="flex flex-col gap-3">
          <button
            type="button"
            disabled={!inputs.emailToReply.trim() || summarizing}
            onClick={() => void summarizer.run(inputs.emailToReply)}
            className="btn-ghost w-full"
          >
            {summarizing ? <Spinner size={13} /> : <ScanText size={13} />} Summarize this email
          </button>
          <SummaryCard summarizer={summarizer} />
          {inputs.emailToReply.trim() && (
            <div>
              <span className="label">Smart replies, one click</span>
              <div className="flex flex-wrap gap-1.5">
                {REPLY_INTENTS.map((intent) => (
                  <button
                    key={intent.id}
                    type="button"
                    disabled={busy}
                    onClick={() => onSmartReply(intent.instruction)}
                    className="rounded-md border border-white/[0.08] px-2.5 py-1 text-[12px] text-slate-300 transition hover:border-electric/60 hover:text-slate-50 disabled:opacity-40"
                  >
                    {intent.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {replyMode && (
        <section>
          <label htmlFor="reply-instructions" className="label">
            What should your reply include? <span className="text-slate-500">(optional)</span>
          </label>
          <textarea
            id="reply-instructions"
            value={inputs.replyInstructions}
            onChange={(e) => set('replyInstructions', e.target.value)}
            placeholder={'Add details or instructions for the AI.\n\n- Thank them for the update\n- Say I can meet Tuesday afternoon'}
            rows={3}
            className="field resize-y leading-relaxed"
          />
          <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500">
            These notes guide the reply. You can also edit the generated draft before inserting it.
          </p>
          <div className="mt-3">
            <VoiceButton onDone={onVoiceDone} autoWrite={autoWrite} onAutoWrite={onAutoWrite} autoLabel="Reply when I stop" />
          </div>
        </section>
      )}

      <section>
        <span className="label">Tone</span>
        <div className="flex flex-wrap gap-2">
          {TONES.map((tone) => (
            <Pill key={tone.id} selected={inputs.tone === tone.id} onClick={() => set('tone', tone.id)}>
              {tone.label}
            </Pill>
          ))}
        </div>
      </section>

      <section>
        <span className="label">Length</span>
        <Segmented name="length" value={inputs.length} options={LENGTHS} onChange={(v) => set('length', v)} />
      </section>

      <section>
        <label htmlFor="recipient" className="label">
          Recipient <span className="text-slate-500">(optional)</span>
        </label>
        <input
          id="recipient"
          value={inputs.recipient}
          onChange={(e) => set('recipient', e.target.value)}
          placeholder="Hiring Manager, Client, VC Investor…"
          className="field font-mono text-[13px]"
        />
        <div className="mt-2 flex flex-wrap gap-1.5">
          {RECIPIENT_SUGGESTIONS.map((role) => (
            <button
              key={role}
              type="button"
              onClick={() => set('recipient', role)}
              className="rounded-md border border-white/[0.06] px-2 py-1 font-mono text-[11px] text-slate-400 transition hover:border-electric/50 hover:text-slate-100"
            >
              {role}
            </button>
          ))}
        </div>
      </section>

      <div className="flex flex-col gap-3">
        {busy ? (
          <button type="button" onClick={onStop} className="btn-ghost py-2.5">
            <Square size={13} fill="currentColor" /> Stop writing
          </button>
        ) : (
          <button type="button" onClick={onGenerate} className="btn-primary">
            <Wand2 size={15} />
            {replyMode ? 'Write reply' : 'Write email'}
            <span className="ml-1 flex items-center gap-1">
              <Kbd>{modKey}</Kbd>
              <Kbd>↵</Kbd>
            </span>
          </button>
        )}

        <AnimatePresence initial={false} mode="wait">
          {naming ? (
            <motion.div
              key="naming"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex gap-2"
            >
              <input
                autoFocus
                value={templateName}
                onChange={(e) => setTemplateName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') saveTemplate();
                  if (e.key === 'Escape') setNaming(false);
                }}
                placeholder="Template name"
                className="field"
              />
              <button type="button" onClick={saveTemplate} className="btn-ghost">
                Save
              </button>
            </motion.div>
          ) : (
            <motion.button
              key="save"
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              disabled={replyMode ? !inputs.emailToReply.trim() : !inputs.context.trim()}
              onClick={() => setNaming(true)}
              className="inline-flex items-center justify-center gap-1.5 text-xs font-medium text-slate-400 transition hover:text-slate-100 disabled:opacity-40"
            >
              <BookmarkPlus size={13} /> Save these settings as a template
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
