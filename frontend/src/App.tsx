import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { History, Settings as SettingsIcon, UserRound, X } from 'lucide-react';
import clsx from 'clsx';
import { DEFAULT_INPUTS, DEFAULT_PROFILE, DEFAULT_SETTINGS, HISTORY_LIMIT } from './constants';
import { HistoryPanel } from './components/HistoryPanel';
import { InputStudio } from './components/InputStudio';
import { Logo } from './components/Logo';
import { OutputCanvas } from './components/OutputCanvas';
import { ProfileModal } from './components/ProfileModal';
import { SettingsModal } from './components/SettingsModal';
import { useToast } from './components/Toast';
import { IconButton } from './components/ui';
import { closeDrawer, readCurrentThread } from './extension/bridge';
import { useCompact } from './hooks/useCompact';
import { useBackendStatus, type BackendStatus } from './hooks/useBackendStatus';
import { useGenerator } from './hooks/useGenerator';
import { useSummarizer } from './hooks/useSummarizer';
import { usePersisted } from './hooks/usePersisted';
import { isDrawer, isInstant } from './lib/env';
import { normalizeSettings } from './lib/settings';
import { uid } from './lib/utils';
import type { Attachment, ComposeInputs, HistoryItem, Length, Profile, RefineAction, RefineOptions, Settings, Tab, Template, Tone } from './types';

const TABS: { id: Tab; label: string }[] = [
  { id: 'compose', label: 'Compose' },
  { id: 'refine', label: 'Refine' },
  { id: 'history', label: 'History' },
];

const STATUS_BADGE: Record<BackendStatus, { label: string; dot: string }> = {
  checking: { label: 'Checking…', dot: 'bg-slate-500' },
  ready: { label: 'AI ready', dot: 'bg-emerald-400' },
  'no-key': { label: 'No API key', dot: 'bg-amber-400' },
  offline: { label: 'Backend offline', dot: 'bg-rose-400' },
  demo: { label: 'Demo mode', dot: 'bg-slate-400' },
};

const STATUS_HINT: Partial<Record<BackendStatus, string>> = {
  'no-key': 'The backend is running but has no Gemini key. Put GEMINI_API_KEY=... in backend/.env, then restart the backend.',
  offline: 'The backend is not running. In the backend folder run: mvn spring-boot:run',
};

export default function App() {
  const toast = useToast();
  const compact = useCompact();

  const [savedSettings, setSettings, settingsReady] = usePersisted<Settings>('mc:settings', DEFAULT_SETTINGS);
  const settings = normalizeSettings(savedSettings);
  const [savedProfile, setProfile, profileReady] = usePersisted<Profile>('mc:profile', DEFAULT_PROFILE);
  const profile: Profile = { ...DEFAULT_PROFILE, ...savedProfile };
  const [voiceAuto, setVoiceAuto] = usePersisted<boolean>('mc:voiceAuto', true);
  const [savedInputs, setInputs, inputsReady] = usePersisted<ComposeInputs>('mc:inputs', DEFAULT_INPUTS);
  const inputs = { ...DEFAULT_INPUTS, ...savedInputs };
  const [history, setHistory] = usePersisted<HistoryItem[]>('mc:history', []);
  const [templates, setTemplates] = usePersisted<Template[]>('mc:templates', []);

  const [tab, setTab] = useState<Tab>('compose');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [attachment, setAttachment] = useState<Attachment | null>(null);
  const [currentId, setCurrentId] = useState<string | null>(null);

  const backend = useBackendStatus(settings);
  const refreshBackend = backend.refresh;
  const gen = useGenerator(settings);
  const summarizer = useSummarizer(settings);
  const busy = gen.status === 'thinking' || gen.status === 'streaming';

  const generate = useCallback(
    async (override?: ComposeInputs) => {
      if (busy) return;
      const run = override ?? inputs;
      const hasPrompt = run.mode === 'reply' ? run.emailToReply.trim() : run.context.trim() || attachment;
      if (!hasPrompt) {
        toast(run.mode === 'reply' ? 'Paste the email you want to reply to first.' : 'Add a few notes first.', 'info');
        return;
      }
      if (settings.provider === 'mock' && run.mode === 'compose' && attachment?.data) {
        toast('Reading PDFs and images needs the AI backend. Switch from Demo mode in Settings.', 'info');
        return;
      }
      setTab('refine');
      const result = await gen.run({
        kind: 'generate',
        inputs: run,
        profile,
        attachments: run.mode === 'compose' && attachment ? [attachment] : undefined,
      });
      if (!result) refreshBackend();
      if (result) {
        const id = uid();
        setCurrentId(id);
        setHistory((h) => [{ id, createdAt: Date.now(), inputs: run, draft: result }, ...h].slice(0, HISTORY_LIMIT));
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [refreshBackend, busy, gen, inputs, attachment, settings.provider, savedProfile, setHistory, toast],
  );

  const refine = async (action: RefineAction, options?: RefineOptions) => {
    const result = await gen.run({ kind: 'refine', action, draft: gen.draft, options, profile });
    if (result && currentId) setHistory((h) => h.map((item) => (item.id === currentId ? { ...item, draft: result } : item)));
  };

  /** Voice-to-email: the transcript becomes the notes (or reply instructions), then the email is written. */
  const handleVoice = (text: string) => {
    const field = inputs.mode === 'reply' ? 'replyInstructions' : 'context';
    const existing = inputs[field].trimEnd();
    const next: ComposeInputs = { ...inputs, [field]: existing ? `${existing} ${text}` : text };
    setInputs(next);
    if (voiceAuto) void generate(next);
  };

  const smartReply = (instruction: string) => {
    const next: ComposeInputs = { ...inputs, mode: 'reply', replyInstructions: instruction };
    setInputs(next);
    void generate(next);
  };

  const quickTemplate = (t: { tone: Tone; length: Length; context: string }) => {
    setInputs({ ...inputs, mode: 'compose', tone: t.tone, length: t.length, context: t.context });
  };

  /** Extension: read the open email and write a reply in one click. */
  const instantReply = useCallback(async () => {
    try {
      const text = await readCurrentThread();
      if (!text.trim()) {
        toast('No email found on this tab. Open a message first.', 'info');
        return;
      }
      const next: ComposeInputs = { ...inputs, mode: 'reply', emailToReply: text, replyInstructions: '' };
      setInputs(next);
      await generate(next);
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Could not read this tab.', 'error');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inputs, generate, toast]);

  const instantStarted = useRef(false);
  useEffect(() => {
    if (!isInstant || instantStarted.current || !settingsReady || !inputsReady || !profileReady) return;
    instantStarted.current = true;
    void instantReply();
  }, [settingsReady, inputsReady, profileReady, instantReply]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        void generate();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [generate]);

  const restore = (item: HistoryItem) => {
    setInputs({ ...DEFAULT_INPUTS, ...item.inputs });
    gen.load(item.draft);
    setCurrentId(item.id);
    setTab('refine');
    setHistoryOpen(false);
  };

  const useTemplate = (template: Template) => {
    const templateInputs = { ...DEFAULT_INPUTS, ...template.inputs };
    setInputs((current) => ({ ...templateInputs, context: current.context || templateInputs.context }));
    setTab('compose');
    setHistoryOpen(false);
    toast(`Template “${template.name}” applied`);
  };

  const saveTemplate = (name: string) => {
    setTemplates((t) => [{ id: uid(), name, inputs }, ...t].slice(0, 20));
    toast('Template saved');
  };

  const historyPanel = (
    <HistoryPanel
      history={history}
      templates={templates}
      onRestore={restore}
      onUseTemplate={useTemplate}
      onDeleteHistory={(id) => setHistory((h) => h.filter((i) => i.id !== id))}
      onDeleteTemplate={(id) => setTemplates((t) => t.filter((i) => i.id !== id))}
      onClearHistory={() => setHistory([])}
    />
  );

  const studio = (
    <InputStudio
      inputs={inputs}
      busy={busy}
      onChange={setInputs}
      onGenerate={() => void generate()}
      onStop={gen.stop}
      onSaveTemplate={saveTemplate}
      templates={templates}
      autoWrite={voiceAuto}
      onAutoWrite={setVoiceAuto}
      attachment={attachment}
      onAttachment={setAttachment}
      summarizer={summarizer}
      onVoiceDone={handleVoice}
      onSmartReply={smartReply}
      onInstantReply={() => void instantReply()}
      onQuickTemplate={quickTemplate}
    />
  );

  const canvas = (
    <OutputCanvas
      draft={gen.draft}
      status={gen.status}
      error={gen.error}
      canUndo={gen.canUndo}
      onChange={gen.setDraft}
      onRefine={(a, o) => void refine(a, o)}
      onUndo={gen.undo}
    />
  );

  return (
    <div className="flex h-full flex-col">
      <header className="flex shrink-0 items-center justify-between border-b border-white/[0.06] px-4 py-3">
        <div className="flex items-center gap-2.5">
          <Logo />
          <span className="text-[15px] font-semibold tracking-tight">Mailcraft</span>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="flex items-center gap-1.5 rounded-md border border-white/[0.08] px-1.5 py-0.5 font-mono text-[10px] text-slate-400 transition hover:border-electric/50 hover:text-slate-100"
            title={backend.model ? `Model: ${backend.model}` : 'Open settings'}
          >
            <span className={clsx('h-1.5 w-1.5 rounded-full', STATUS_BADGE[backend.status].dot)} />
            {STATUS_BADGE[backend.status].label}
          </button>
        </div>
        <div className="flex items-center gap-1">
          {!compact && (
            <IconButton label={historyOpen ? 'Hide history' : 'Show history'} onClick={() => setHistoryOpen((o) => !o)} className={clsx(historyOpen && 'bg-white/[0.08] text-slate-50')}>
              <History size={16} />
            </IconButton>
          )}
          <IconButton label="My writing profile" onClick={() => setProfileOpen(true)}>
            <UserRound size={16} />
          </IconButton>
          <IconButton label="Settings" onClick={() => setSettingsOpen(true)}>
            <SettingsIcon size={16} />
          </IconButton>
          {isDrawer && (
            <IconButton label="Close panel" onClick={closeDrawer}>
              <X size={16} />
            </IconButton>
          )}
        </div>
      </header>

      {STATUS_HINT[backend.status] && (
        <div role="status" className="shrink-0 border-b border-amber-400/20 bg-amber-400/[0.07] px-4 py-2 text-[12.5px] leading-snug text-amber-100">
          {STATUS_HINT[backend.status]}{' '}
          <button type="button" onClick={backend.refresh} className="font-medium underline underline-offset-2">
            Check again
          </button>
        </div>
      )}

      {compact ? (
        <>
          <nav className="relative flex shrink-0 border-b border-white/[0.06] px-2" role="tablist">
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={clsx('relative flex-1 px-3 py-2.5 text-[13px] font-medium transition-colors', tab === t.id ? 'text-slate-50' : 'text-slate-500 hover:text-slate-300')}
              >
                {t.label}
                {tab === t.id && (
                  <motion.span layoutId="tab-underline" transition={{ type: 'spring', stiffness: 500, damping: 38 }} className="absolute inset-x-3 -bottom-px h-0.5 rounded-full bg-gradient-to-r from-electric to-violet" />
                )}
              </button>
            ))}
          </nav>
          <main className="min-h-0 flex-1 overflow-y-auto p-4">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={tab}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.14 }}
                className={tab === 'refine' ? 'h-full' : undefined}
              >
                {tab === 'compose' && studio}
                {tab === 'refine' && canvas}
                {tab === 'history' && historyPanel}
              </motion.div>
            </AnimatePresence>
          </main>
        </>
      ) : (
        <div className="flex min-h-0 flex-1">
          <aside className="w-[400px] shrink-0 overflow-y-auto border-r border-white/[0.06] p-6">{studio}</aside>
          <main className="min-w-0 flex-1 overflow-y-auto p-6">{canvas}</main>
          <AnimatePresence initial={false}>
            {historyOpen && (
              <motion.aside
                initial={{ width: 0, opacity: 0 }}
                animate={{ width: 340, opacity: 1 }}
                exit={{ width: 0, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 380, damping: 38 }}
                className="shrink-0 overflow-hidden border-l border-white/[0.06]"
              >
                <div className="h-full w-[340px] overflow-y-auto p-5">{historyPanel}</div>
              </motion.aside>
            )}
          </AnimatePresence>
        </div>
      )}

      <ProfileModal open={profileOpen} profile={profile} onSave={setProfile} onClose={() => setProfileOpen(false)} />
      <SettingsModal open={settingsOpen} settings={settings} onSave={setSettings} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}
