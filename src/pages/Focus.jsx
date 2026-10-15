import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Pause, RotateCcw, Check, ChevronDown } from 'lucide-react';
import { useStore } from '@/store/useStore';

const MODES = { work: 'Focus', shortBreak: 'Short Break', longBreak: 'Long Break' };

export default function Focus() {
  const tasks = useStore((s) => s.tasks);
  const settings = useStore((s) => s.settings);
  const completeTask = useStore((s) => s.completeTask);
  const pomo = settings.pomodoro || { work: 25, shortBreak: 5, longBreak: 15, sessionsBeforeLongBreak: 4 };

  const [mode, setMode] = useState('work');
  const [secondsLeft, setSecondsLeft] = useState(pomo.work * 60);
  const [running, setRunning] = useState(false);
  const [sessionCount, setSessionCount] = useState(0);
  const [selectedTaskId, setSelectedTaskId] = useState('');
  const [pickerOpen, setPickerOpen] = useState(false);
  const [justFinished, setJustFinished] = useState(false);
  const intervalRef = useRef(null);

  const incompleteTasks = tasks.filter((t) => !t.completed && !t.archived);
  const selectedTask = tasks.find((t) => t.id === selectedTaskId);

  useEffect(() => {
    setSecondsLeft(pomo[mode === 'work' ? 'work' : mode] * 60);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode]);

  useEffect(() => {
    if (running) {
      intervalRef.current = setInterval(() => {
        setSecondsLeft((s) => {
          if (s <= 1) {
            clearInterval(intervalRef.current);
            handleSessionComplete();
            return 0;
          }
          return s - 1;
        });
      }, 1000);
    } else {
      clearInterval(intervalRef.current);
    }
    return () => clearInterval(intervalRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);

  const handleSessionComplete = () => {
    setRunning(false);
    setJustFinished(true);
    setTimeout(() => setJustFinished(false), 2200);
    if (mode === 'work') {
      const next = sessionCount + 1;
      setSessionCount(next);
      setMode(next % pomo.sessionsBeforeLongBreak === 0 ? 'longBreak' : 'shortBreak');
    } else {
      setMode('work');
    }
  };

  const reset = () => {
    setRunning(false);
    setSecondsLeft(pomo[mode] * 60);
  };

  const totalSeconds = pomo[mode] * 60;
  const progress = 1 - secondsLeft / totalSeconds;
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  const circumference = 2 * Math.PI * 120;

  return (
    <div className="h-full flex flex-col items-center justify-center relative overflow-hidden">
      <div className="absolute inset-0 bg-grain pointer-events-none" />

      <div className="flex gap-2 mb-8 no-drag relative z-10">
        {Object.entries(MODES).map(([key, label]) => (
          <button
            key={key}
            onClick={() => { setMode(key); setRunning(false); }}
            className={`text-xs px-4 py-2 rounded-full transition-colors ${mode === key ? 'bg-accent-500 text-white' : 'bg-white/5 text-white/40 hover:bg-white/10'}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="relative z-10">
        <svg width="280" height="280" className="-rotate-90">
          <circle cx="140" cy="140" r="120" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="10" />
          <motion.circle
            cx="140" cy="140" r="120" fill="none"
            stroke={mode === 'work' ? '#7c5cff' : '#3ddc97'}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            animate={{ strokeDashoffset: circumference * (1 - progress) }}
            transition={{ duration: 0.6, ease: 'linear' }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="text-5xl font-display font-bold tabular-nums">{mm}:{ss}</div>
          <div className="text-xs text-white/40 mt-2">{MODES[mode]} · Session {sessionCount + 1}</div>
        </div>
      </div>

      <div className="mt-8 relative z-10 no-drag">
        <button onClick={() => setPickerOpen((p) => !p)} className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-sm text-white/60 max-w-xs">
          <span className="truncate">{selectedTask ? selectedTask.title : 'No task selected'}</span>
          <ChevronDown size={14} />
        </button>
        <AnimatePresence>
          {pickerOpen && (
            <motion.div
              initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
              className="absolute top-full mt-2 w-72 glass rounded-xl border border-white/10 shadow-card max-h-56 overflow-y-auto z-20 left-1/2 -translate-x-1/2"
            >
              {incompleteTasks.length === 0 && <div className="p-4 text-xs text-white/30 text-center">No open tasks</div>}
              {incompleteTasks.map((t) => (
                <button
                  key={t.id}
                  onClick={() => { setSelectedTaskId(t.id); setPickerOpen(false); }}
                  className="w-full text-left px-3 py-2 text-sm hover:bg-white/8 truncate"
                >
                  {t.title}
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="flex items-center gap-4 mt-8 relative z-10 no-drag">
        <button onClick={reset} className="w-11 h-11 rounded-full bg-white/5 hover:bg-white/10 flex items-center justify-center text-white/50">
          <RotateCcw size={17} />
        </button>
        <button
          onClick={() => setRunning((r) => !r)}
          className="w-16 h-16 rounded-full bg-accent-500 hover:bg-accent-400 flex items-center justify-center shadow-glow"
        >
          {running ? <Pause size={24} /> : <Play size={24} className="ml-1" />}
        </button>
        {selectedTask && (
          <button
            onClick={() => completeTask(selectedTask.id)}
            className="w-11 h-11 rounded-full bg-success/15 hover:bg-success/25 flex items-center justify-center text-success"
          >
            <Check size={17} />
          </button>
        )}
      </div>

      <AnimatePresence>
        {justFinished && (
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
            className="absolute inset-0 flex items-center justify-center bg-base-950/80 backdrop-blur-sm z-30"
          >
            <div className="text-center">
              <div className="text-2xl font-display font-bold text-accent-300 mb-1">Session complete 🎉</div>
              <div className="text-sm text-white/50">{mode === 'work' ? 'Time for a break.' : 'Back to it.'}</div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
