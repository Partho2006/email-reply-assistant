import { Bookmark, Clock, Trash2 } from 'lucide-react';
import { TONES } from '../constants';
import { timeAgo } from '../lib/utils';
import type { HistoryItem, Template } from '../types';
import { IconButton } from './ui';

interface Props {
  history: HistoryItem[];
  templates: Template[];
  onRestore: (item: HistoryItem) => void;
  onUseTemplate: (template: Template) => void;
  onDeleteHistory: (id: string) => void;
  onDeleteTemplate: (id: string) => void;
  onClearHistory: () => void;
}

const toneLabel = (id: string) => TONES.find((t) => t.id === id)?.label ?? id;

export function HistoryPanel({ history, templates, onRestore, onUseTemplate, onDeleteHistory, onDeleteTemplate, onClearHistory }: Props) {
  return (
    <div className="flex flex-col gap-6">
      <section>
        <h3 className="mb-2 flex items-center gap-1.5 text-xs font-medium text-slate-400">
          <Bookmark size={12} /> Templates
        </h3>
        {templates.length === 0 ? (
          <p className="rounded-lg border border-dashed border-white/10 px-3 py-4 text-[13px] leading-relaxed text-slate-500">
            Save your tone, length and recipient from the Compose screen to reuse them here.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {templates.map((template) => (
              <li key={template.id} className="surface glow flex items-center gap-1 pr-1">
                <button type="button" onClick={() => onUseTemplate(template)} className="min-w-0 flex-1 px-3 py-2.5 text-left">
                  <span className="block truncate text-sm font-medium text-slate-100">{template.name}</span>
                  <span className="block truncate font-mono text-[11px] text-slate-500">
                    {toneLabel(template.inputs.tone)} · {template.inputs.length}
                    {template.inputs.recipient ? ` · ${template.inputs.recipient}` : ''}
                  </span>
                </button>
                <IconButton label={`Delete template ${template.name}`} onClick={() => onDeleteTemplate(template.id)}>
                  <Trash2 size={14} />
                </IconButton>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="flex items-center gap-1.5 text-xs font-medium text-slate-400">
            <Clock size={12} /> Recent drafts
          </h3>
          {history.length > 0 && (
            <button type="button" onClick={onClearHistory} className="text-xs text-slate-500 transition hover:text-rose-300">
              Clear all
            </button>
          )}
        </div>
        {history.length === 0 ? (
          <p className="rounded-lg border border-dashed border-white/10 px-3 py-4 text-[13px] leading-relaxed text-slate-500">
            Drafts you generate are kept on this device so you can pick them back up.
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {history.map((item) => (
              <li key={item.id} className="surface glow flex items-start gap-1 pr-1">
                <button type="button" onClick={() => onRestore(item)} className="min-w-0 flex-1 px-3 py-2.5 text-left">
                  <span className="block truncate text-sm font-medium text-slate-100">{item.draft.subject || 'Untitled draft'}</span>
                  <span className="mt-0.5 line-clamp-2 text-[12.5px] leading-snug text-slate-400">{item.draft.body}</span>
                  <span className="mt-1.5 block font-mono text-[11px] text-slate-500">{timeAgo(item.createdAt)}</span>
                </button>
                <IconButton label="Delete draft" className="mt-1" onClick={() => onDeleteHistory(item.id)}>
                  <Trash2 size={14} />
                </IconButton>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
