import { useMemo, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, Clock, AlertTriangle, Flag, Flame, Trophy, Plus } from 'lucide-react';
import { useStore } from '@/store/useStore';
import TaskCard from '@/components/tasks/TaskCard';
import { isToday, isOverdue, xpForLevel, greeting, localDateKey } from '@/lib/helpers';
import TiltCard from '@/components/common/TiltCard';

function AnimatedNumber({ value }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    let raf;
    const start = performance.now();
    const from = display;
    const duration = 600;
    function tick(now) {
      const p = Math.min(1, (now - start) / duration);
      setDisplay(Math.round(from + (value - from) * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return <>{display}</>;
}

export default function Dashboard({ onEditTask, onNewTask }) {
  const tasks = useStore((s) => s.tasks);
  const gamification = useStore((s) => s.gamification);
  const userName = useStore((s) => s.settings.userName);

  const stats = useMemo(() => {
    const active = tasks.filter((t) => !t.archived);
    const completedToday = active.filter((t) => t.completed && t.completedAt && localDateKey(new Date(t.completedAt)) === localDateKey());
    const remaining = active.filter((t) => !t.completed);
    const overdue = active.filter((t) => isOverdue(t));
    const highPriority = remaining.filter((t) => t.priority === 'high');
    const total = active.length;
    const completionPct = total ? Math.round((active.filter((t) => t.completed).length / total) * 100) : 0;
    const todaysTasks = active.filter((t) => !t.completed && (!t.dueDate || isToday(t.dueDate))).sort((a, b) => (a.dueTime || '').localeCompare(b.dueTime || ''));
    return { completedToday: completedToday.length, remaining: remaining.length, overdue: overdue.length, highPriority: highPriority.length, completionPct, todaysTasks };
  }, [tasks]);

  const xpNeeded = xpForLevel(gamification.level);
  const xpPct = Math.min(100, Math.round((gamification.xp / xpNeeded) * 100));

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold">{greeting()}{userName ? `, ${userName}` : ''}</h1>
          <p className="text-white/40 text-sm mt-1">{new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}</p>
        </div>
        <button
          onClick={onNewTask}
          className="no-drag flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent-500 hover:bg-accent-400 transition-colors font-medium text-sm shadow-glow"
        >
          <Plus size={16} /> New Task
        </button>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <StatCard icon={CheckCircle2} label="Completed Today" value={stats.completedToday} color="text-success" />
        <StatCard icon={Clock} label="Remaining" value={stats.remaining} color="text-accent-400" />
        <StatCard icon={AlertTriangle} label="Overdue" value={stats.overdue} color="text-danger" />
        <StatCard icon={Flag} label="High Priority" value={stats.highPriority} color="text-warning" />
      </div>

      <div className="grid grid-cols-3 gap-4">
        <TiltCard className="col-span-2 card-surface rounded-xl2 p-5" max={6}>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display font-semibold text-sm">Overall Completion</h3>
            <span className="text-2xl font-display font-bold text-accent-400"><AnimatedNumber value={stats.completionPct} />%</span>
          </div>
          <div className="h-2.5 bg-white/5 rounded-full overflow-hidden">
            <motion.div
              className="h-full bg-gradient-to-r from-accent-600 to-accent-400 rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${stats.completionPct}%` }}
              transition={{ duration: 0.8, ease: 'easeOut' }}
            />
          </div>
        </TiltCard>

        <TiltCard className="card-surface rounded-xl2 p-5" max={6}>
          <div className="flex items-center gap-2 mb-1">
            <Flame size={16} className="text-warning" />
            <h3 className="font-display font-semibold text-sm">Streak</h3>
          </div>
          <div className="text-3xl font-display font-bold"><AnimatedNumber value={gamification.streak} /> <span className="text-sm text-white/40 font-normal">days</span></div>
        </TiltCard>
      </div>

      <TiltCard className="card-surface rounded-xl2 p-5" max={5}>
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <Trophy size={16} className="text-gold" />
            <h3 className="font-display font-semibold text-sm">Level {gamification.level}</h3>
          </div>
          <span className="text-xs text-white/40">{gamification.xp} / {xpNeeded} XP · {gamification.totalCompleted} total completed</span>
        </div>
        <div className="h-2 bg-white/5 rounded-full overflow-hidden">
          <motion.div
            className="h-full bg-gold-shine bg-[length:200%_auto] animate-shine rounded-full"
            initial={{ width: 0 }}
            animate={{ width: `${xpPct}%` }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
          />
        </div>
      </TiltCard>

      <div>
        <h3 className="font-display font-semibold text-sm mb-3 text-white/70">Today's Tasks ({stats.todaysTasks.length})</h3>
        {stats.todaysTasks.length === 0 ? (
          <EmptyState onNewTask={onNewTask} />
        ) : (
          <div className="space-y-2.5">
            <AnimatePresence initial={false}>
              {stats.todaysTasks.map((t) => (
                <motion.div key={t.id} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.15 }}>
                  <TaskCard task={t} onEdit={onEditTask} />
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color }) {
  return (
    <TiltCard max={10} className="card-surface rounded-xl2 p-4 cursor-default">
      <Icon size={18} className={color} />
      <div className="text-2xl font-display font-bold mt-2"><AnimatedNumber value={value} /></div>
      <div className="text-xs text-white/40 mt-0.5">{label}</div>
    </TiltCard>
  );
}

function EmptyState({ onNewTask }) {
  return (
    <div className="card-surface rounded-xl2 py-10 flex flex-col items-center justify-center text-center">
      <div className="w-16 h-16 rounded-full bg-accent-500/10 flex items-center justify-center mb-3 animate-floaty">
        <CheckCircle2 size={28} className="text-accent-400" />
      </div>
      <p className="text-white/60 text-sm mb-3">Nothing scheduled for today. Nice and clear.</p>
      <button onClick={onNewTask} className="text-xs px-3 py-1.5 rounded-lg bg-accent-500/15 text-accent-300 hover:bg-accent-500/25">
        Create your first task
      </button>
    </div>
  );
}
