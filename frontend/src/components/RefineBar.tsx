import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Briefcase, Languages, Palette, SpellCheck, Undo2, Zap } from 'lucide-react';
import { LANGUAGES, REFINES, TONES } from '../constants';
import type { RefineAction, RefineOptions } from '../types';

interface Props {
  disabled: boolean;
  canUndo: boolean;
  onRefine: (action: RefineAction, options?: RefineOptions) => void;
  onUndo: () => void;
}

const ICONS: Record<RefineAction, JSX.Element> = {
  punchier: <Zap size={13} />,
  grammar: <SpellCheck size={13} />,
  translate: <Languages size={13} />,
  formal: <Briefcase size={13} />,
  tone: <Palette size={13} />,
};

export function RefineBar({ disabled, canUndo, onRefine, onUndo }: Props) {
  const [picker, setPicker] = useState<'language' | 'tone' | null>(null);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        {REFINES.map((action) => (
          <button
            key={action.id}
            type="button"
            disabled={disabled}
            aria-expanded={action.id === 'translate' ? picker === 'language' : undefined}
            onClick={() => {
              if (action.id === 'translate') setPicker((open) => (open === 'language' ? null : 'language'));
              else {
                setPicker(null);
                onRefine(action.id);
              }
            }}
            className="btn-ghost"
          >
            {ICONS[action.id]}
            {action.label}
          </button>
        ))}
        <button type="button" disabled={disabled} aria-expanded={picker === 'tone'} onClick={() => setPicker((open) => (open === 'tone' ? null : 'tone'))} className="btn-ghost">
          {ICONS.tone}
          Switch tone
        </button>
        {canUndo && (
          <button type="button" onClick={onUndo} disabled={disabled} className="btn-ghost ml-auto text-slate-400">
            <Undo2 size={13} /> Undo
          </button>
        )}
      </div>

      <AnimatePresence initial={false}>
        {picker && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 36 }}
            className="overflow-hidden"
          >
            <div className="flex flex-wrap gap-1.5 pt-1">
              {(picker === 'language'
                ? LANGUAGES.map((language) => ({ key: language, label: language, run: () => onRefine('translate', { language }) }))
                : TONES.map((tone) => ({ key: tone.id, label: tone.label, run: () => onRefine('tone', { tone: tone.id }) }))
              ).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    setPicker(null);
                    item.run();
                  }}
                  className="rounded-md border border-white/[0.08] px-2.5 py-1 text-xs text-slate-300 transition hover:border-electric/60 hover:text-slate-50"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
