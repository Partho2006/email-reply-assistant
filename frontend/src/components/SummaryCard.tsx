import { X } from 'lucide-react';
import type { Summarizer } from '../hooks/useSummarizer';

const LABELS = ['TL;DR', 'They want', 'Deadlines', 'Suggested next step'];

function parse(text: string): { label: string; value: string }[] {
  const rows: { label: string; value: string }[] = [];
  for (const line of text.split('\n')) {
    const label = LABELS.find((l) => line.toLowerCase().startsWith(`${l.toLowerCase()}:`));
    if (label) rows.push({ label, value: line.slice(label.length + 1).trim() });
    else if (rows.length && line.trim()) rows[rows.length - 1].value += ` ${line.trim()}`;
  }
  return rows;
}

export function SummaryCard({ summarizer }: { summarizer: Summarizer }) {
  const { text, status, error, clear } = summarizer;
  if (status === 'idle') return null;
  const rows = parse(text);

  return (
    <div className="surface relative p-3.5" aria-live="polite">
      <button type="button" onClick={clear} aria-label="Close summary" className="absolute right-2 top-2 rounded p-1 text-slate-500 hover:text-slate-100">
        <X size={13} />
      </button>
      {error ? (
        <p role="alert" className="pr-6 text-[13px] text-rose-300">{error}</p>
      ) : rows.length === 0 ? (
        <div className="flex flex-col gap-2 pr-6">
          <div className="shimmer h-3 w-4/5" />
          <div className="shimmer h-3 w-3/5" />
        </div>
      ) : (
        <dl className="flex flex-col gap-2 pr-5">
          {rows.map((row) => (
            <div key={row.label}>
              <dt className="font-mono text-[10.5px] uppercase tracking-wide text-indigo-300">{row.label}</dt>
              <dd className="text-[13px] leading-snug text-slate-100">{row.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}
