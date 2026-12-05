import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Briefcase, Languages, SpellCheck, Undo2, Zap } from 'lucide-react';
import { LANGUAGES, REFINES } from '../constants';
import type { RefineAction } from '../types';

interface Props {
  disabled: boolean;
  canUndo: boolean;
  onRefine: (action: RefineAction, language?: string) => void;
  onUndo: () => void;
}

const ICONS: Record<RefineAction, JSX.Element> = {
  punchier: <Zap size={13} />,
  grammar: <SpellCheck size={13} />,
  translate: <Languages size={13} />,
  formal: <Briefcase size={13} />,
};

export function RefineBar({ disabled, canUndo, onRefine, onUndo }: Props) {
  const [picking, setPicking] = useState(false);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        {REFINES.map((action) => (
          <button
            key={action.id}
            type="button"
            disabled={disabled}
            aria-expanded={action.id === 'translate' ? picking : undefined}
            onClick={() => {
              if (action.id === 'translate') setPicking((open) => !open);
              else {
                setPicking(false);
                onRefine(action.id);
              }
            }}
            className="btn-ghost"
          >
            {ICONS[action.id]}
            {action.label}
          </button>
        ))}
        {canUndo && (
          <button type="button" onClick={onUndo} disabled={disabled} className="btn-ghost ml-auto text-slate-400">
            <Undo2 size={13} /> Undo
          </button>
        )}
      </div>

      <AnimatePresence initial={false}>
        {picking && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 36 }}
            className="overflow-hidden"
          >
            <div className="flex flex-wrap gap-1.5 pt-1">
              {LANGUAGES.map((language) => (
                <button
                  key={language}
                  type="button"
                  disabled={disabled}
                  onClick={() => {
                    setPicking(false);
                    onRefine('translate', language);
                  }}
                  className="rounded-md border border-white/[0.08] px-2.5 py-1 text-xs text-slate-300 transition hover:border-electric/60 hover:text-slate-50"
                >
                  {language}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
