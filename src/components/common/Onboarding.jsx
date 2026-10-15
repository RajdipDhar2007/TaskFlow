import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bell, Keyboard, Rocket, ChevronRight, User } from 'lucide-react';
import { useStore } from '@/store/useStore';

const STEPS = ['welcome', 'name', 'reminders', 'shortcuts'];

export default function Onboarding({ onDone }) {
  const [step, setStep] = useState(0);
  const [name, setName] = useState('');
  const updateSettings = useStore((s) => s.updateSettings);

  const finish = () => {
    const patch = { onboardingComplete: true };
    if (name.trim()) patch.userName = name.trim();
    updateSettings(patch);
    onDone();
  };

  const next = () => {
    if (step === STEPS.length - 1) finish();
    else setStep((s) => s + 1);
  };

  const skip = () => {
    const patch = { onboardingComplete: true };
    if (name.trim()) patch.userName = name.trim();
    updateSettings(patch);
    onDone();
  };

  return (
    <div className="fixed inset-0 z-[70] bg-black/95 backdrop-blur-xl flex items-center justify-center">
      <div className="w-[560px] card-surface rounded-2xl p-8 shadow-card relative">
        <button onClick={skip} className="absolute top-4 right-4 text-xs text-white/40 hover:text-white/70">Skip</button>

        <AnimatePresence mode="wait">
          {STEPS[step] === 'welcome' && (
            <motion.div key="welcome" {...fade}>
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-accent-500 to-accent-700 flex items-center justify-center shadow-glow mb-5">
                <Rocket size={26} />
              </div>
              <h2 className="text-2xl font-display font-bold mb-2">Welcome to TaskFlow</h2>
              <p className="text-white/60 text-sm leading-relaxed">
                Your premium command center for tasks, habits, focus sessions and analytics — built to feel fast, satisfying, and genuinely useful.
              </p>
            </motion.div>
          )}

          {STEPS[step] === 'name' && (
            <motion.div key="name" {...fade}>
              <div className="w-14 h-14 rounded-2xl bg-accent-500/15 flex items-center justify-center mb-5">
                <User size={24} className="text-accent-400" />
              </div>
              <h2 className="text-xl font-display font-bold mb-2">What should we call you?</h2>
              <p className="text-white/60 text-sm leading-relaxed mb-4">
                TaskFlow will greet you by name every time you open it.
              </p>
              <input
                autoFocus
                value={name}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && next()}
                placeholder="Your name…"
                className="w-full bg-white/5 rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 ring-accent-500/50"
              />
            </motion.div>
          )}

          {STEPS[step] === 'reminders' && (
            <motion.div key="reminders" {...fade}>
              <div className="w-14 h-14 rounded-2xl bg-accent-500/15 flex items-center justify-center mb-5">
                <Bell size={24} className="text-accent-400" />
              </div>
              <h2 className="text-xl font-display font-bold mb-2">Reminders that actually work</h2>
              <p className="text-white/60 text-sm leading-relaxed">
                Set a due date and reminder on any task and TaskFlow will notify you — even minimized to the system tray. Snooze in 5, 10 or 30 minutes right from the notification.
              </p>
            </motion.div>
          )}

          {STEPS[step] === 'shortcuts' && (
            <motion.div key="shortcuts" {...fade}>
              <div className="w-14 h-14 rounded-2xl bg-accent-500/15 flex items-center justify-center mb-5">
                <Keyboard size={24} className="text-accent-400" />
              </div>
              <h2 className="text-xl font-display font-bold mb-4">Move at the speed of thought</h2>
              <div className="space-y-2 text-sm">
                {[['Ctrl + N', 'New Task'], ['Ctrl + K', 'Command Palette / Search'], ['Ctrl + ,', 'Settings'], ['Space', 'Complete selected task']].map(([k, v]) => (
                  <div key={k} className="flex items-center justify-between px-3 py-2 rounded-lg bg-white/5">
                    <span className="text-white/60">{v}</span>
                    <kbd className="text-[11px] px-2 py-0.5 rounded bg-white/10">{k}</kbd>
                  </div>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="flex items-center justify-between mt-8">
          <div className="flex gap-1.5">
            {STEPS.map((_, i) => (
              <div key={i} className={`h-1.5 rounded-full transition-all ${i === step ? 'w-6 bg-accent-500' : 'w-1.5 bg-white/15'}`} />
            ))}
          </div>
          <button
            onClick={next}
            className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-accent-500 hover:bg-accent-400 transition-colors font-medium text-sm shadow-glow"
          >
            {step === STEPS.length - 1 ? 'Get Started' : 'Continue'} <ChevronRight size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}

const fade = {
  initial: { opacity: 0, x: 16 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: -16 },
  transition: { duration: 0.25 },
};
