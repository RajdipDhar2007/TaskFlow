import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Search, SlidersHorizontal } from 'lucide-react';
import { useStore } from '@/store/useStore';
import TaskCard from '@/components/tasks/TaskCard';
import { isOverdue, isToday } from '@/lib/helpers';

const FILTERS = ['all', 'today', 'overdue', 'high priority', 'completed', 'incomplete'];

export default function Tasks({ onEditTask, onNewTask }) {
  const tasks = useStore((s) => s.tasks);
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');

  const categories = useMemo(() => ['all', ...new Set(tasks.map((t) => t.category).filter(Boolean))], [tasks]);

  const filtered = useMemo(() => {
    let list = tasks.filter((t) => !t.archived);
    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter((t) =>
        t.title?.toLowerCase().includes(q) ||
        t.description?.toLowerCase().includes(q) ||
        t.notes?.toLowerCase().includes(q) ||
        (t.tags || []).some((tag) => tag.toLowerCase().includes(q))
      );
    }
    if (category !== 'all') list = list.filter((t) => t.category === category);
    switch (filter) {
      case 'today': list = list.filter((t) => t.dueDate && isToday(t.dueDate)); break;
      case 'overdue': list = list.filter((t) => isOverdue(t)); break;
      case 'high priority': list = list.filter((t) => t.priority === 'high'); break;
      case 'completed': list = list.filter((t) => t.completed); break;
      case 'incomplete': list = list.filter((t) => !t.completed); break;
      default: break;
    }
    return list.sort((a, b) => (a.completed === b.completed ? 0 : a.completed ? 1 : -1));
  }, [tasks, query, filter, category]);

  return (
    <div className="p-8 max-w-4xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-display font-bold">Tasks</h1>
        <button onClick={onNewTask} className="no-drag flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent-500 hover:bg-accent-400 font-medium text-sm shadow-glow">
          <Plus size={16} /> New Task
        </button>
      </div>

      <div className="flex items-center gap-3">
        <div className="flex-1 flex items-center gap-2 bg-white/5 rounded-xl px-3 py-2.5">
          <Search size={15} className="text-white/30" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tasks, tags, notes…"
            className="flex-1 bg-transparent outline-none text-sm placeholder:text-white/30"
          />
        </div>
        <div className="flex items-center gap-2 bg-white/5 rounded-xl px-3 py-2.5">
          <SlidersHorizontal size={14} className="text-white/30" />
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="bg-transparent outline-none text-sm capitalize">
            {categories.map((c) => <option key={c} value={c} className="bg-base-800">{c}</option>)}
          </select>
        </div>
      </div>

      <div className="flex gap-2 flex-wrap">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`text-xs px-3 py-1.5 rounded-full capitalize transition-colors ${
              filter === f ? 'bg-accent-500 text-white' : 'bg-white/5 text-white/50 hover:bg-white/10'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      <div className="space-y-2.5">
        {filtered.length === 0 ? (
          <div className="card-surface rounded-xl2 py-14 text-center text-white/40 text-sm">No tasks match this view.</div>
        ) : (
          <AnimatePresence initial={false}>
            {filtered.map((t) => (
              <motion.div key={t.id} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.15 }}>
                <TaskCard task={t} onEdit={onEditTask} />
              </motion.div>
            ))}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}
