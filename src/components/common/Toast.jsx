import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Trophy, Sparkles } from 'lucide-react';

export function Toast({ toast, onClear }) {
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(onClear, 3500);
    return () => clearTimeout(t);
  }, [toast, onClear]);

  return (
    <div className="fixed top-12 right-6 z-[60] pointer-events-none">
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -20, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            className="pointer-events-auto glass border border-gold/40 shadow-gold rounded-xl px-4 py-3 flex items-center gap-3 min-w-[260px]"
          >
            <div className="w-9 h-9 rounded-full bg-gold/15 flex items-center justify-center text-gold shrink-0">
              <Trophy size={18} />
            </div>
            <div className="text-sm">
              <div className="font-semibold text-gold">{toast.type === 'achievement' ? 'Achievement Unlocked' : 'Nice!'}</div>
              <div className="text-white/60 text-xs">{toast.message}</div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export function Confetti({ trigger }) {
  const pieces = Array.from({ length: 24 });
  return (
    <AnimatePresence>
      {trigger > 0 && (
        <motion.div
          key={trigger}
          className="fixed inset-0 pointer-events-none z-[55] overflow-hidden"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          {pieces.map((_, i) => {
            const left = Math.random() * 100;
            const delay = Math.random() * 0.15;
            const duration = 1.1 + Math.random() * 0.6;
            const colors = ['#7c5cff', '#f4c95d', '#3ddc97', '#ff5c7c', '#8f6cff'];
            const color = colors[i % colors.length];
            return (
              <motion.div
                key={i}
                initial={{ top: '35%', left: `${left}%`, opacity: 1, rotate: 0 }}
                animate={{ top: '105%', opacity: 0, rotate: 360 }}
                transition={{ duration, delay, ease: 'easeIn' }}
                style={{ position: 'absolute', width: 7, height: 10, background: color, borderRadius: 2 }}
              />
            );
          })}
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function XPBurst({ show }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.div
          initial={{ opacity: 0, scale: 0.5, y: 0 }}
          animate={{ opacity: 1, scale: 1, y: -20 }}
          exit={{ opacity: 0, y: -40 }}
          className="absolute -top-2 right-2 text-gold text-xs font-bold flex items-center gap-1"
        >
          <Sparkles size={12} /> +XP
        </motion.div>
      )}
    </AnimatePresence>
  );
}
