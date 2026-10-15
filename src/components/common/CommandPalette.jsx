import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Plus, Search as SearchIcon, CalendarDays, BarChart3, Timer, Flame,
  Settings as SettingsIcon, Download, Upload, Kanban, LayoutDashboard, CheckCircle2, Wind,
} from 'lucide-react';
import { useStore, bridge } from '@/store/useStore';

export default function CommandPalette({ open, onClose, setPage, onNewTask }) {
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);
  const tasks = useStore((s) => s.tasks);
  const updateSettings = useStore((s) => s.updateSettings);
  const settings = useStore((s) => s.settings);

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  const commands = useMemo(() => ([
    { id: 'new-task', label: 'New Task', icon: Plus, action: () => onNewTask() },
    { id: 'dashboard', label: 'Go to Dashboard', icon: LayoutDashboard, action: () => setPage('dashboard') },
    { id: 'calendar', label: 'Go to Calendar', icon: CalendarDays, action: () => setPage('calendar') },
    { id: 'kanban', label: 'Go to Kanban', icon: Kanban, action: () => setPage('kanban') },
    { id: 'analytics', label: 'Go to Analytics', icon: BarChart3, action: () => setPage('analytics') },
    { id: 'focus', label: 'Start Focus Mode', icon: Timer, action: () => setPage('focus') },
    { id: 'habits', label: 'Go to Habits', icon: Flame, action: () => setPage('habits') },
    { id: 'settings', label: 'Open Settings', icon: SettingsIcon, action: () => setPage('settings') },
    {
      id: 'toggle-reduced-motion', label: settings.reducedMotion ? 'Turn Animations On' : 'Reduce Motion', icon: Wind,
      action: () => updateSettings({ reducedMotion: !settings.reducedMotion }),
    },
    {
      id: 'export', label: 'Export Data (JSON)', icon: Download,
      action: async () => {
        const json = await bridge.data.exportJSON();
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url; a.download = 'taskflow-backup.json'; a.click();
      },
    },
  ]), [onNewTask, setPage, updateSettings, settings.reducedMotion]);

  const filteredCommands = commands.filter((c) => c.label.toLowerCase().includes(query.toLowerCase()));
  const filteredTasks = query.length > 0
    ? tasks.filter((t) => t.title?.toLowerCase().includes(query.toLowerCase())).slice(0, 6)
    : [];

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape' && open) onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-start justify-center pt-32 bg-black/50 backdrop-blur-sm"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="w-[560px] max-h-[60vh] glass rounded-2xl shadow-card overflow-hidden border border-white/10"
            initial={{ opacity: 0, y: -12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -12, scale: 0.97 }}
            transition={{ type: 'spring', bounce: 0.2, duration: 0.35 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-4 py-3 border-b border-white/10">
              <SearchIcon size={16} className="text-white/40" />
              <input
                ref={inputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Type a command or search tasks…"
                className="flex-1 bg-transparent outline-none text-sm placeholder:text-white/30"
              />
              <kbd className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-white/40">Esc</kbd>
            </div>
            <div className="overflow-y-auto max-h-[46vh] py-2">
              {filteredTasks.length > 0 && (
                <div className="px-2 mb-1">
                  <div className="px-2 py-1 text-[10px] uppercase tracking-wider text-white/30">Tasks</div>
                  {filteredTasks.map((t) => (
                    <button
                      key={t.id}
                      onClick={() => { setPage('tasks'); onClose(); }}
                      className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-white/8 text-sm text-left"
                    >
                      <CheckCircle2 size={15} className={t.completed ? 'text-success' : 'text-white/30'} />
                      <span className="flex-1 truncate">{t.title}</span>
                    </button>
                  ))}
                </div>
              )}
              <div className="px-2">
                <div className="px-2 py-1 text-[10px] uppercase tracking-wider text-white/30">Commands</div>
                {filteredCommands.map((c) => {
                  const Icon = c.icon;
                  return (
                    <button
                      key={c.id}
                      onClick={() => { c.action(); onClose(); }}
                      className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-white/8 text-sm text-left"
                    >
                      <Icon size={15} className="text-accent-400" />
                      <span>{c.label}</span>
                    </button>
                  );
                })}
                {filteredCommands.length === 0 && filteredTasks.length === 0 && (
                  <div className="px-3 py-6 text-center text-sm text-white/30">No results</div>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
