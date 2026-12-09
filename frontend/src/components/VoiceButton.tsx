import { Mic, Square } from 'lucide-react';
import clsx from 'clsx';
import { VOICE_LANGS } from '../constants';
import { speechErrorMessage, useSpeech } from '../hooks/useSpeech';
import { usePersisted } from '../hooks/usePersisted';
import { isExtension, isTab } from '../lib/env';

interface Props {
  onDone: (text: string) => void;
  autoWrite: boolean;
  onAutoWrite: (value: boolean) => void;
  autoLabel: string;
}

export function VoiceButton({ onDone, autoWrite, onAutoWrite, autoLabel }: Props) {
  const [lang, setLang] = usePersisted<string>('mc:voiceLang', 'en-IN');
  const { supported, listening, interim, errorCode, start, stop } = useSpeech(lang, onDone);

  if (!supported) {
    return <p className="text-[11.5px] text-slate-500">Voice input needs Chrome or Edge.</p>;
  }

  const blocked = errorCode === 'not-allowed' || errorCode === 'service-not-allowed';

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={listening ? stop : start}
          aria-pressed={listening}
          className={clsx(
            'inline-flex items-center gap-2 rounded-lg px-3 py-2 text-[13px] font-medium transition active:scale-[0.98]',
            listening ? 'bg-rose-500/20 text-rose-100 ring-1 ring-rose-400/50' : 'btn-ghost !px-3',
          )}
        >
          {listening ? (
            <>
              <span className="relative grid h-4 w-4 place-items-center">
                <span className="absolute inset-0 animate-ping rounded-full bg-rose-400/60" />
                <Square size={9} fill="currentColor" className="relative" />
              </span>
              Stop
            </>
          ) : (
            <>
              <Mic size={14} /> Dictate
            </>
          )}
        </button>
        <select
          aria-label="Voice language"
          value={lang}
          disabled={listening}
          onChange={(e) => setLang(e.target.value)}
          className="rounded-lg border border-white/[0.08] bg-black/25 px-2 py-2 text-[12.5px] text-slate-300 outline-none focus:border-electric/60"
        >
          {VOICE_LANGS.map((l) => (
            <option key={l.code} value={l.code} className="bg-ink-900">
              {l.label}
            </option>
          ))}
        </select>
        <label className="ml-auto flex cursor-pointer items-center gap-1.5 text-[12px] text-slate-400">
          <input type="checkbox" checked={autoWrite} onChange={(e) => onAutoWrite(e.target.checked)} className="accent-indigo-500" />
          {autoLabel}
        </label>
      </div>

      {listening && (
        <p className="rounded-lg border border-white/[0.06] bg-black/20 px-3 py-2 text-[13px] italic leading-snug text-slate-300" aria-live="polite">
          {interim || 'Listening… speak naturally.'}
        </p>
      )}

      {errorCode && (
        <p role="alert" className="text-[12px] leading-snug text-rose-300">
          {speechErrorMessage(errorCode)}{' '}
          {blocked && isExtension && !isTab && (
            <button
              type="button"
              className="font-medium underline underline-offset-2"
              onClick={() => void chrome.tabs.create({ url: chrome.runtime.getURL('popup.html?tab=1') })}
            >
              Open a tab to allow the microphone
            </button>
          )}
        </p>
      )}
    </div>
  );
}
