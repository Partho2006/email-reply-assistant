import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, Check, Info } from 'lucide-react';

type Kind = 'success' | 'error' | 'info';
interface Item {
  id: number;
  message: string;
  kind: Kind;
}

type Push = (message: string, kind?: Kind) => void;
const ToastContext = createContext<Push>(() => undefined);
export const useToast = (): Push => useContext(ToastContext);

const ICONS = {
  success: <Check size={14} className="text-emerald-400" />,
  error: <AlertCircle size={14} className="text-rose-400" />,
  info: <Info size={14} className="text-indigo-300" />,
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<Item[]>([]);
  const counter = useRef(0);

  const push = useCallback<Push>((message, kind = 'success') => {
    const id = ++counter.current;
    setItems((prev) => [...prev.slice(-2), { id, message, kind }]);
    window.setTimeout(() => setItems((prev) => prev.filter((t) => t.id !== id)), kind === 'error' ? 4500 : 2400);
  }, []);

  return (
    <ToastContext.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[100] flex flex-col items-center gap-2 px-4" aria-live="polite">
        <AnimatePresence>
          {items.map((item) => (
            <motion.div
              key={item.id}
              layout
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 420, damping: 30 }}
              className="pointer-events-auto flex max-w-full items-center gap-2 rounded-lg border border-white/10 bg-ink-900/95 px-3.5 py-2 text-[13px] text-slate-50 shadow-2xl backdrop-blur-md"
            >
              {ICONS[item.kind]}
              <span>{item.message}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}
