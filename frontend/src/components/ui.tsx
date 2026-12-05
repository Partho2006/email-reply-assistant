import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { motion } from 'framer-motion';
import { Loader2 } from 'lucide-react';
import clsx from 'clsx';

export function Kbd({ children }: { children: ReactNode }) {
  return (
    <kbd className="rounded border border-white/15 bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] font-medium leading-none text-slate-300">
      {children}
    </kbd>
  );
}

export function Spinner({ size = 14 }: { size?: number }) {
  return <Loader2 size={size} className="animate-spin" aria-hidden />;
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
}

export function IconButton({ label, className, children, ...rest }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={clsx(
        'grid h-8 w-8 place-items-center rounded-lg text-slate-400 transition duration-200 hover:bg-white/[0.08] hover:text-slate-50 active:scale-95 disabled:opacity-40',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

interface PillProps {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
}

export function Pill({ selected, onClick, children }: PillProps) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.95 }}
      transition={{ type: 'spring', stiffness: 500, damping: 28 }}
      aria-pressed={selected}
      onClick={onClick}
      className={clsx(
        'rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition-colors duration-200',
        selected
          ? 'border-electric/60 bg-electric/15 text-slate-50 shadow-[0_0_20px_-6px_rgba(99,102,241,0.8)]'
          : 'border-white/[0.08] bg-white/[0.03] text-slate-400 hover:border-white/20 hover:text-slate-200',
      )}
    >
      {children}
    </motion.button>
  );
}

interface SegmentedProps<T extends string> {
  name: string;
  value: T;
  options: { id: T; label: string }[];
  onChange: (value: T) => void;
}

export function Segmented<T extends string>({ name, value, options, onChange }: SegmentedProps<T>) {
  return (
    <div role="radiogroup" className="relative flex rounded-lg border border-white/[0.08] bg-black/25 p-0.5">
      {options.map((option) => {
        const active = option.id === value;
        return (
          <button
            key={option.id}
            type="button"
            role="radio"
            aria-checked={active}
            onClick={() => onChange(option.id)}
            className={clsx(
              'relative flex-1 rounded-md px-3 py-1.5 text-[12.5px] font-medium transition-colors',
              active ? 'text-slate-50' : 'text-slate-400 hover:text-slate-200',
            )}
          >
            {active && (
              <motion.span
                layoutId={`seg-${name}`}
                transition={{ type: 'spring', stiffness: 460, damping: 36 }}
                className="absolute inset-0 rounded-md bg-white/[0.1] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)]"
              />
            )}
            <span className="relative">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
