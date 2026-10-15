import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStore } from '@/store/useStore';
import { monthMatrix, PRIORITY_COLORS, localDateKey } from '@/lib/helpers';
import TiltCard from '@/components/common/TiltCard';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const VIEWS = ['month', 'week', 'day'];

export default function CalendarPage({ onEditTask, onNewTask }) {
  const tasks = useStore((s) => s.tasks);
  const updateTask = useStore((s) => s.updateTask);
  const settings = useStore((s) => s.settings);
  const [cursor, setCursor] = useState(new Date());
  const [view, setView] = useState('month');
  const [dragTaskId, setDragTaskId] = useState(null);

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const cells = useMemo(() => monthMatrix(year, month, settings.firstDayOfWeek), [year, month, settings.firstDayOfWeek]);

  const tasksByDate = useMemo(() => {
    const map = {};
    tasks.forEach((t) => {
      if (!t.dueDate || t.archived) return;
      (map[t.dueDate] ||= []).push(t);
    });
    return map;
  }, [tasks]);

  const shiftMonth = (delta) => setCursor(new Date(year, month + delta, 1));

  const handleDrop = (dateKey) => {
    if (!dragTaskId) return;
    updateTask(dragTaskId, { dueDate: dateKey });
    setDragTaskId(null);
  };

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-5 h-full flex flex-col">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-display font-bold">
            {cursor.toLocaleDateString(undefined, { month: 'long', year: 'numeric' })}
          </h1>
          <div className="flex items-center gap-1">
            <button onClick={() => shiftMonth(-1)} className="no-drag p-1.5 rounded-lg hover:bg-white/10 text-white/50"><ChevronLeft size={16} /></button>
            <button onClick={() => setCursor(new Date())} className="no-drag text-xs px-2.5 py-1.5 rounded-lg hover:bg-white/10 text-white/50">Today</button>
            <button onClick={() => shiftMonth(1)} className="no-drag p-1.5 rounded-lg hover:bg-white/10 text-white/50"><ChevronRight size={16} /></button>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex bg-white/5 rounded-lg p-1">
            {VIEWS.map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={`text-xs px-3 py-1.5 rounded-md capitalize transition-colors ${view === v ? 'bg-accent-500 text-white' : 'text-white/50'}`}
              >
                {v}
              </button>
            ))}
          </div>
          <button onClick={onNewTask} className="no-drag flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-accent-500 hover:bg-accent-400 text-sm font-medium shadow-glow">
            <Plus size={15} /> New
          </button>
        </div>
      </div>

      {view === 'month' && (
        <div className="flex-1 flex flex-col card-surface rounded-xl2 overflow-hidden">
          <div className="grid grid-cols-7 border-b border-white/5">
            {WEEKDAYS.map((d) => (
              <div key={d} className="text-center text-[11px] uppercase tracking-wide text-white/30 py-2.5">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 flex-1">
            {cells.map((date, i) => {
              const key = date ? localDateKey(date) : `blank-${i}`;
              const dayTasks = date ? tasksByDate[key] || [] : [];
              const isCurrentDay = date && key === localDateKey();
              return (
                <motion.div
                  key={key}
                  onDragOver={(e) => date && e.preventDefault()}
                  onDrop={() => date && handleDrop(key)}
                  className={`border-b border-r border-white/5 p-1.5 min-h-[92px] ${!date ? 'bg-white/[0.015]' : ''}`}
                >
                  {date && (
                    <>
                      <div className={`text-xs mb-1 w-5 h-5 flex items-center justify-center rounded-full ${isCurrentDay ? 'bg-accent-500 text-white font-semibold' : 'text-white/40'}`}>
                        {date.getDate()}
                      </div>
                      <div className="space-y-1">
                        {dayTasks.slice(0, 3).map((t) => {
                          const pr = PRIORITY_COLORS[t.priority] || PRIORITY_COLORS.medium;
                          return (
                            <div
                              key={t.id}
                              draggable
                              onDragStart={() => setDragTaskId(t.id)}
                              onClick={() => onEditTask(t)}
                              className={`text-[10px] px-1.5 py-0.5 rounded truncate cursor-pointer ${pr.bg} ${pr.text} ${t.completed ? 'line-through opacity-50' : ''}`}
                              title={t.title}
                            >
                              {t.title}
                            </div>
                          );
                        })}
                        {dayTasks.length > 3 && (
                          <div className="text-[10px] text-white/30 pl-1">+{dayTasks.length - 3} more</div>
                        )}
                      </div>
                    </>
                  )}
                </motion.div>
              );
            })}
          </div>
        </div>
      )}

      {view !== 'month' && (
        <AgendaView
          date={cursor}
          view={view}
          tasksByDate={tasksByDate}
          onEditTask={onEditTask}
        />
      )}
    </div>
  );
}

function AgendaView({ date, view, tasksByDate, onEditTask }) {
  const days = view === 'day' ? [date] : Array.from({ length: 7 }, (_, i) => {
    const d = new Date(date);
    const offset = (d.getDay() + 6) % 7;
    d.setDate(d.getDate() - offset + i);
    return d;
  });

  return (
    <div className="flex-1 grid gap-3 overflow-y-auto" style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}>
      {days.map((d) => {
        const key = localDateKey(d);
        const dayTasks = (tasksByDate[key] || []).sort((a, b) => (a.dueTime || '').localeCompare(b.dueTime || ''));
        return (
          <TiltCard key={key} max={3} scale={1.008} className="card-surface rounded-xl2 p-3">
            <div className="text-xs font-semibold text-white/60 mb-2">
              {d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric' })}
            </div>
            <div className="space-y-1.5">
              {dayTasks.length === 0 && <div className="text-[11px] text-white/25">No tasks</div>}
              {dayTasks.map((t) => {
                const pr = PRIORITY_COLORS[t.priority] || PRIORITY_COLORS.medium;
                return (
                  <button
                    key={t.id}
                    onClick={() => onEditTask(t)}
                    className={`w-full text-left text-[11px] px-2 py-1.5 rounded-lg ${pr.bg} ${pr.text} ${t.completed ? 'line-through opacity-50' : ''}`}
                  >
                    {t.dueTime && <span className="opacity-70 mr-1">{t.dueTime}</span>}{t.title}
                  </button>
                );
              })}
            </div>
          </TiltCard>
        );
      })}
    </div>
  );
}
