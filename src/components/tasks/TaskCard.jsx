import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import {
  Check, Clock, MoreHorizontal, Copy, Archive, Trash2, Pencil,
  AlarmClock, Repeat, Flag, ChevronDown,
} from 'lucide-react';
import { useStore } from '@/store/useStore';
import { PRIORITY_COLORS, CATEGORY_EMOJI, formatDate, isOverdue, isToday } from '@/lib/helpers';
import TiltCard from '@/components/common/TiltCard';

export default function TaskCard({ task, onEdit, draggable = false, onDragStart }) {
  const [expanded, setExpanded] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [menuPos, setMenuPos] = useState(null);
  const menuBtnRef = useRef(null);
  const menuRef = useRef(null);
  const completeTask = useStore((s) => s.completeTask);
  const duplicateTask = useStore((s) => s.duplicateTask);
  const archiveTask = useStore((s) => s.archiveTask);
  const deleteTask = useStore((s) => s.deleteTask);
  const updateTask = useStore((s) => s.updateTask);

  const pr = PRIORITY_COLORS[task.priority] || PRIORITY_COLORS.medium;
  const overdue = isOverdue(task);
  const subtaskDone = (task.subtasks || []).filter((s) => s.done).length;
  const subtaskTotal = (task.subtasks || []).length;

  const toggleSubtask = (idx) => {
    const subtasks = task.subtasks.map((s, i) => (i === idx ? { ...s, done: !s.done } : s));
    updateTask(task.id, { subtasks });
  };

  const openMenu = () => {
    const rect = menuBtnRef.current?.getBoundingClientRect();
    if (rect) setMenuPos({ top: rect.bottom + 4, left: rect.right - 160 });
    setMenuOpen((m) => !m);
  };

  // The dropdown is portaled to <body> (see render below) so it can never be
  // clipped by TiltCard's `overflow-hidden` (needed for the glare effect).
  // Close it on outside click/scroll instead of onMouseLeave, since a
  // portaled menu is no longer a DOM descendant of the card that opened it.
  useEffect(() => {
    if (!menuOpen) return;
    const close = (e) => {
      if (menuBtnRef.current?.contains(e.target)) return;
      if (menuRef.current?.contains(e.target)) return;
      setMenuOpen(false);
    };
    window.addEventListener('mousedown', close);
    window.addEventListener('scroll', close, true);
    return () => {
      window.removeEventListener('mousedown', close);
      window.removeEventListener('scroll', close, true);
    };
  }, [menuOpen]);

  return (
    <TiltCard
      as={motion.div}
      max={3}
      scale={1.008}
      layout
      draggable={draggable}
      onDragStart={onDragStart}
      whileHover={{ y: -3 }}
      className={`card-surface rounded-xl2 px-4 py-3.5 shadow-card hover:shadow-card-hover transition-shadow ring-1 ${
        task.completed ? 'ring-success/20 opacity-60' : overdue ? 'ring-danger/40' : 'ring-white/5'
      }`}
    >
      <div className="flex items-start gap-3">
        <motion.button
          whileTap={{ scale: 0.85 }}
          onClick={() => completeTask(task.id)}
          className={`mt-0.5 shrink-0 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${
            task.completed ? 'bg-success border-success' : `border-white/25 hover:${pr.ring}`
          }`}
        >
          {task.completed && <Check size={12} className="text-base-950" strokeWidth={3} />}
        </motion.button>

        <div className="flex-1 min-w-0" onClick={() => setExpanded((e) => !e)}>
          <div className="flex items-center gap-2">
            <span className={`text-sm font-medium truncate ${task.completed ? 'line-through text-white/40' : 'text-white/90'}`}>
              {task.title}
            </span>
            {task.recurrence && task.recurrence !== 'none' && <Repeat size={12} className="text-white/30 shrink-0" />}
          </div>

          <div className="flex items-center gap-2 mt-1.5 flex-wrap">
            <span className={`text-[10px] px-1.5 py-0.5 rounded-md ${pr.bg} ${pr.text} font-medium flex items-center gap-1`}>
              <Flag size={9} /> {task.priority}
            </span>
            <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-white/5 text-white/50">
              {CATEGORY_EMOJI[task.category] || '🗂️'} {task.category}
            </span>
            {task.dueDate && (
              <span className={`text-[10px] flex items-center gap-1 ${overdue ? 'text-danger' : isToday(task.dueDate) ? 'text-accent-400' : 'text-white/40'}`}>
                <Clock size={10} /> {formatDate(task.dueDate)} {task.dueTime}
              </span>
            )}
            {task.reminderMinutesBefore ? <AlarmClock size={11} className="text-white/30" /> : null}
            {subtaskTotal > 0 && (
              <span className="text-[10px] text-white/40">{subtaskDone}/{subtaskTotal} subtasks</span>
            )}
          </div>

          {expanded && task.description && (
            <p className="text-xs text-white/50 mt-2 leading-relaxed">{task.description}</p>
          )}

          {expanded && subtaskTotal > 0 && (
            <div className="mt-2 space-y-1">
              {task.subtasks.map((st, idx) => (
                <label key={idx} className="flex items-center gap-2 text-xs text-white/60">
                  <input type="checkbox" checked={!!st.done} onChange={() => toggleSubtask(idx)} className="accent-accent-500" />
                  <span className={st.done ? 'line-through text-white/30' : ''}>{st.text}</span>
                </label>
              ))}
            </div>
          )}

          {expanded && task.tags?.length > 0 && (
            <div className="flex gap-1 mt-2 flex-wrap">
              {task.tags.map((t) => (
                <span key={t} className="text-[10px] px-1.5 py-0.5 rounded bg-accent-500/10 text-accent-300">#{t}</span>
              ))}
            </div>
          )}
        </div>

        <div className="relative shrink-0">
          <button
            ref={menuBtnRef}
            onClick={openMenu}
            className="no-drag opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-white/10 text-white/40"
          >
            <MoreHorizontal size={16} />
          </button>
          {menuOpen && menuPos && createPortal(
            <div
              ref={menuRef}
              style={{ position: 'fixed', top: menuPos.top, left: menuPos.left }}
              className="z-50 w-40 glass rounded-lg shadow-card py-1 border border-white/10"
            >
              <MenuItem icon={Pencil} label="Edit" onClick={() => { onEdit(task); setMenuOpen(false); }} />
              <MenuItem icon={Copy} label="Duplicate" onClick={() => { duplicateTask(task.id); setMenuOpen(false); }} />
              <MenuItem icon={Archive} label="Archive" onClick={() => { archiveTask(task.id); setMenuOpen(false); }} />
              <MenuItem icon={Trash2} label="Delete" danger onClick={() => { deleteTask(task.id); setMenuOpen(false); }} />
            </div>,
            document.body
          )}
        </div>

        {(task.description || subtaskTotal > 0) && (
          <ChevronDown size={14} className={`text-white/20 mt-1 transition-transform ${expanded ? 'rotate-180' : ''}`} />
        )}
      </div>
    </TiltCard>
  );
}

function MenuItem({ icon: Icon, label, onClick, danger }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-2 px-3 py-1.5 text-xs hover:bg-white/8 ${danger ? 'text-danger' : 'text-white/70'}`}
    >
      <Icon size={13} /> {label}
    </button>
  );
}
