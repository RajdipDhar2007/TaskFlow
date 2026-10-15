import { useMemo, useState } from 'react';
import { Plus, Flame, Trash2, X } from 'lucide-react';
import { motion } from 'framer-motion';
import { useStore } from '@/store/useStore';
import { heatColor, localDateKey } from '@/lib/helpers';
import TiltCard from '@/components/common/TiltCard';

const ICONS = ['✅', '📚', '💪', '💧', '🧘', '🏃', '💻', '😴', '🎯', '🎨'];

export default function Habits() {
  const habits = useStore((s) => s.habits);
  const createHabit = useStore((s) => s.createHabit);
  const deleteHabit = useStore((s) => s.deleteHabit);
  const toggleHabitToday = useStore((s) => s.toggleHabitToday);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('✅');

  const todayKey = localDateKey();

  const handleAdd = async () => {
    if (!name.trim()) return;
    await createHabit({ name: name.trim(), icon });
    setName(''); setIcon('✅'); setAdding(false);
  };

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-display font-bold">Habits</h1>
        <button onClick={() => setAdding(true)} className="no-drag flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent-500 hover:bg-accent-400 font-medium text-sm shadow-glow">
          <Plus size={16} /> Add Habit
        </button>
      </div>

      {adding && (
        <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="card-surface rounded-xl2 p-4 flex items-center gap-3">
          <div className="flex gap-1">
            {ICONS.map((i) => (
              <button key={i} onClick={() => setIcon(i)} className={`w-8 h-8 rounded-lg flex items-center justify-center text-lg ${icon === i ? 'bg-accent-500/30 ring-2 ring-accent-500' : 'bg-white/5'}`}>
                {i}
              </button>
            ))}
          </div>
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
            placeholder="Habit name (e.g. Read, Exercise, Practice coding)…"
            className="input-select flex-1"
          />
          <button onClick={handleAdd} className="px-4 py-2 rounded-lg bg-accent-500 text-sm font-medium">Add</button>
          <button onClick={() => setAdding(false)} className="text-white/40"><X size={16} /></button>
        </motion.div>
      )}

      {habits.length === 0 && !adding && (
        <TiltCard max={4} className="card-surface rounded-xl2 py-14 text-center">
          <div className="text-3xl mb-2">🔥</div>
          <p className="text-white/50 text-sm mb-3">No habits yet. Consistency starts with one.</p>
          <button onClick={() => setAdding(true)} className="text-xs px-3 py-1.5 rounded-lg bg-accent-500/15 text-accent-300">Create your first habit</button>
        </TiltCard>
      )}

      <div className="space-y-4">
        {habits.map((h) => (
          <HabitRow key={h.id} habit={h} todayKey={todayKey} onToggle={() => toggleHabitToday(h.id)} onDelete={() => deleteHabit(h.id)} />
        ))}
      </div>
    </div>
  );
}

function HabitRow({ habit, todayKey, onToggle, onDelete }) {
  const streak = useMemo(() => computeStreak(habit.completions), [habit.completions]);
  const weekPct = useMemo(() => {
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(); d.setDate(d.getDate() - i);
      return localDateKey(d);
    });
    const done = days.filter((d) => habit.completions[d]).length;
    return Math.round((done / 7) * 100);
  }, [habit.completions]);

  const heatCells = useMemo(() => {
    const cells = [];
    for (let i = 89; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i);
      const key = localDateKey(d);
      cells.push({ key, done: !!habit.completions[key] });
    }
    return cells;
  }, [habit.completions]);

  const doneToday = !!habit.completions[todayKey];

  return (
    <TiltCard max={2.5} scale={1.006} className="card-surface rounded-xl2 p-4">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center text-lg">{habit.icon}</div>
        <div className="flex-1">
          <div className="font-medium text-sm">{habit.name}</div>
          <div className="flex items-center gap-3 text-[11px] text-white/40 mt-0.5">
            <span className="flex items-center gap-1"><Flame size={11} className="text-warning" /> {streak} day streak</span>
            <span>{weekPct}% this week</span>
          </div>
        </div>
        <button
          onClick={onToggle}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${doneToday ? 'bg-success text-base-950' : 'bg-white/5 text-white/50 hover:bg-white/10'}`}
        >
          {doneToday ? 'Done today' : 'Mark done'}
        </button>
        <button onClick={onDelete} className="text-white/20 hover:text-danger"><Trash2 size={14} /></button>
      </div>

      <div className="flex flex-wrap gap-[3px] mt-3 max-w-full">
        {heatCells.map((c) => (
          <div key={c.key} className={`heatmap-cell ${heatColor(c.done ? 1 : 0)}`} title={c.key} />
        ))}
      </div>
    </TiltCard>
  );
}

function computeStreak(completions) {
  let streak = 0;
  const d = new Date();
  // Bounded to ~50 years of consecutive days so a corrupted/imported
  // completions object (or a future clock skew) can never turn this into an
  // unbounded loop that hangs the render.
  const MAX_ITERATIONS = 18250;
  for (let i = 0; i < MAX_ITERATIONS; i++) {
    const key = localDateKey(d);
    if (!completions[key]) break;
    streak += 1;
    d.setDate(d.getDate() - 1);
  }
  return streak;
}
