import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X, Plus, Trash2 } from 'lucide-react';
import { useStore } from '@/store/useStore';
import { localDateKey } from '@/lib/helpers';

const CATEGORIES = ['General', 'Work', 'Study', 'Health', 'Personal', 'Finance', 'Home'];
const PRIORITIES = ['low', 'medium', 'high'];
const RECURRENCE = ['none', 'daily', 'weekly', 'monthly'];

const EMPTY = {
  title: '', description: '', category: 'General', priority: 'medium',
  dueDate: '', dueTime: '', reminderMinutesBefore: '', recurrence: 'none',
  tags: [], subtasks: [], estimatedMinutes: '', notes: '',
};

export default function TaskModal({ open, onClose, editingTask }) {
  const [form, setForm] = useState(EMPTY);
  const [tagInput, setTagInput] = useState('');
  const [subtaskInput, setSubtaskInput] = useState('');
  const createTask = useStore((s) => s.createTask);
  const updateTask = useStore((s) => s.updateTask);
  const settings = useStore((s) => s.settings);

  useEffect(() => {
    if (open) {
      setForm(
        editingTask
          ? { ...EMPTY, ...editingTask }
          : {
              ...EMPTY,
              dueDate: localDateKey(),
              priority: settings.defaultPriority || 'medium',
              reminderMinutesBefore: settings.defaultReminderMinutesBefore || '',
            }
      );
    }
  }, [open, editingTask, settings]);

  const handleSave = useCallback(async () => {
    setForm((current) => {
      if (!current.title.trim()) return current;
      const payload = {
        ...current,
        reminderMinutesBefore: current.reminderMinutesBefore ? Number(current.reminderMinutesBefore) : null,
        estimatedMinutes: current.estimatedMinutes ? Number(current.estimatedMinutes) : null,
        dueDate: current.dueDate || null,
        dueTime: current.dueTime || null,
      };
      (editingTask ? updateTask(editingTask.id, payload) : createTask(payload)).then(onClose);
      return current;
    });
  }, [editingTask, updateTask, createTask, onClose]);

  // handleSave is stable via useCallback above, but we still route the
  // keyboard shortcut through a ref so this effect only ever needs to
  // (de)register the window listener when `open`/`onClose` actually change —
  // never on every keystroke like the original version did.
  const saveRef = useRef(handleSave);
  saveRef.current = handleSave;

  useEffect(() => {
    function onKey(e) {
      if (!open) return;
      if (e.key === 'Escape') onClose();
      if (e.ctrlKey && e.key === 'Enter') saveRef.current();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const addTag = () => {
    if (!tagInput.trim()) return;
    set({ tags: [...(form.tags || []), tagInput.trim().replace(/^#/, '')] });
    setTagInput('');
  };
  const removeTag = (t) => set({ tags: form.tags.filter((x) => x !== t) });

  const addSubtask = () => {
    if (!subtaskInput.trim()) return;
    set({ subtasks: [...(form.subtasks || []), { text: subtaskInput.trim(), done: false }] });
    setSubtaskInput('');
  };
  const removeSubtask = (idx) => set({ subtasks: form.subtasks.filter((_, i) => i !== idx) });

  return (
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-6"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose}
      >
        <motion.div
          className="w-full max-w-xl max-h-[85vh] overflow-y-auto glass rounded-2xl shadow-card border border-white/10"
          initial={{ opacity: 0, scale: 0.94, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 8 }}
          transition={{ type: 'spring', bounce: 0.2, duration: 0.35 }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-between px-5 py-4 border-b border-white/10">
            <h3 className="font-display font-semibold">{editingTask ? 'Edit Task' : 'New Task'}</h3>
            <button onClick={onClose} className="text-white/40 hover:text-white/80"><X size={18} /></button>
          </div>

          <div className="p-5 space-y-4">
            <input
              autoFocus
              value={form.title}
              onChange={(e) => set({ title: e.target.value })}
              placeholder="Task title…"
              className="w-full bg-white/5 rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 ring-accent-500/50"
            />
            <textarea
              value={form.description}
              onChange={(e) => set({ description: e.target.value })}
              placeholder="Description…"
              rows={2}
              className="w-full bg-white/5 rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 ring-accent-500/50 resize-none"
            />

            <div className="grid grid-cols-2 gap-3">
              <Field label="Category">
                <select value={form.category} onChange={(e) => set({ category: e.target.value })} className="input-select">
                  {CATEGORIES.map((c) => <option key={c} value={c} className="bg-base-800 text-white">{c}</option>)}
                </select>
              </Field>
              <Field label="Priority">
                <div className="flex gap-1.5">
                  {PRIORITIES.map((p) => (
                    <button
                      key={p}
                      onClick={() => set({ priority: p })}
                      className={`flex-1 text-xs py-2 rounded-lg capitalize border transition-colors ${
                        form.priority === p ? 'bg-accent-500/20 border-accent-500 text-accent-300' : 'border-white/10 text-white/50'
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </Field>
            </div>

            <div className="grid grid-cols-3 gap-3">
              <Field label="Due Date">
                <input type="date" value={form.dueDate} onChange={(e) => set({ dueDate: e.target.value })} className="input-select" />
              </Field>
              <Field label="Time">
                <input type="time" value={form.dueTime} onChange={(e) => set({ dueTime: e.target.value })} className="input-select" />
              </Field>
              <Field label="Remind (min before)">
                <input type="number" min="0" value={form.reminderMinutesBefore} onChange={(e) => set({ reminderMinutesBefore: e.target.value })} placeholder="10" className="input-select" />
              </Field>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <Field label="Repeat">
                <select value={form.recurrence} onChange={(e) => set({ recurrence: e.target.value })} className="input-select">
                  {RECURRENCE.map((r) => <option key={r} value={r} className="bg-base-800 text-white capitalize">{r}</option>)}
                </select>
              </Field>
              <Field label="Estimated duration (min)">
                <input type="number" min="0" value={form.estimatedMinutes} onChange={(e) => set({ estimatedMinutes: e.target.value })} placeholder="30" className="input-select" />
              </Field>
            </div>

            <Field label="Tags">
              <div className="flex flex-wrap gap-1.5 mb-1.5">
                {form.tags?.map((t) => (
                  <span key={t} className="text-[11px] px-2 py-0.5 rounded-full bg-accent-500/15 text-accent-300 flex items-center gap-1">
                    #{t} <button onClick={() => removeTag(t)}><X size={10} /></button>
                  </span>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  value={tagInput}
                  onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
                  placeholder="Add tag…"
                  className="input-select flex-1"
                />
                <button onClick={addTag} className="px-3 rounded-lg bg-white/10 hover:bg-white/15"><Plus size={14} /></button>
              </div>
            </Field>

            <Field label="Subtasks">
              <div className="space-y-1 mb-1.5">
                {form.subtasks?.map((s, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-xs bg-white/5 rounded-lg px-2.5 py-1.5">
                    <span className="flex-1">{s.text}</span>
                    <button onClick={() => removeSubtask(idx)} className="text-white/30 hover:text-danger"><Trash2 size={12} /></button>
                  </div>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  value={subtaskInput}
                  onChange={(e) => setSubtaskInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addSubtask())}
                  placeholder="Add subtask…"
                  className="input-select flex-1"
                />
                <button onClick={addSubtask} className="px-3 rounded-lg bg-white/10 hover:bg-white/15"><Plus size={14} /></button>
              </div>
            </Field>

            <Field label="Notes">
              <textarea
                value={form.notes}
                onChange={(e) => set({ notes: e.target.value })}
                rows={2}
                className="w-full bg-white/5 rounded-lg px-3 py-2.5 text-sm outline-none focus:ring-2 ring-accent-500/50 resize-none"
              />
            </Field>
          </div>

          <div className="flex items-center justify-between px-5 py-4 border-t border-white/10">
            <span className="text-[11px] text-white/30">Ctrl + Enter to save</span>
            <div className="flex gap-2">
              <button onClick={onClose} className="px-4 py-2 rounded-lg text-sm text-white/60 hover:bg-white/5">Cancel</button>
              <button
                onClick={handleSave}
                disabled={!form.title.trim()}
                className="px-5 py-2 rounded-lg text-sm font-medium bg-accent-500 hover:bg-accent-400 disabled:opacity-40 shadow-glow"
              >
                {editingTask ? 'Save Changes' : 'Create Task'}
              </button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <label className="block text-[11px] text-white/40 mb-1">{label}</label>
      {children}
    </div>
  );
}
