import { useMemo, useState } from 'react';
import { Plus, X, Pencil, Trash2, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useStore } from '@/store/useStore';
import TaskCard from '@/components/tasks/TaskCard';

export default function Kanban({ onEditTask, onNewTask }) {
  const tasks = useStore((s) => s.tasks);
  const columns = useStore((s) => s.columns);
  const moveTaskToColumn = useStore((s) => s.moveTaskToColumn);
  const addColumn = useStore((s) => s.addColumn);
  const renameColumn = useStore((s) => s.renameColumn);
  const deleteColumn = useStore((s) => s.deleteColumn);

  const [dragId, setDragId] = useState(null);
  const [newColName, setNewColName] = useState('');
  const [addingCol, setAddingCol] = useState(false);
  const [editingCol, setEditingCol] = useState(null);
  const [editName, setEditName] = useState('');

  const byColumn = useMemo(() => {
    const map = {};
    columns.forEach((c) => { map[c] = []; });
    tasks.filter((t) => !t.archived).forEach((t) => {
      const col = columns.includes(t.column) ? t.column : columns[0];
      (map[col] ||= []).push(t);
    });
    return map;
  }, [tasks, columns]);

  const submitAddColumn = async () => {
    if (!newColName.trim()) return;
    await addColumn(newColName);
    setNewColName('');
    setAddingCol(false);
  };

  const startEdit = (col) => {
    setEditingCol(col);
    setEditName(col);
  };

  const submitRename = async (oldName) => {
    if (editName.trim() && editName.trim() !== oldName) {
      await renameColumn(oldName, editName);
    }
    setEditingCol(null);
    setEditName('');
  };

  const handleDelete = async (col) => {
    if (columns.length <= 1) return;
    await deleteColumn(col);
  };

  return (
    <div className="p-8 h-full flex flex-col">
      <div className="flex items-center justify-between mb-5">
        <h1 className="text-2xl font-display font-bold">Kanban Board</h1>
        <button onClick={onNewTask} className="no-drag flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent-500 hover:bg-accent-400 font-medium text-sm shadow-glow">
          <Plus size={16} /> New Task
        </button>
      </div>

      <div className="flex-1 flex gap-4 overflow-x-auto pb-4">
        {columns.map((col) => (
          <div
            key={col}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => dragId && moveTaskToColumn(dragId, col)}
            className="w-72 shrink-0 flex flex-col card-surface rounded-xl2 p-3"
          >
            <div className="flex items-center justify-between px-1 mb-3 gap-1.5">
              {editingCol === col ? (
                <div className="flex items-center gap-1 flex-1">
                  <input
                    autoFocus
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') submitRename(col);
                      if (e.key === 'Escape') setEditingCol(null);
                    }}
                    className="input-select flex-1 text-xs py-1"
                  />
                  <button onClick={() => submitRename(col)} className="text-accent-400 shrink-0"><Check size={14} /></button>
                  <button onClick={() => setEditingCol(null)} className="text-white/40 shrink-0"><X size={14} /></button>
                </div>
              ) : (
                <>
                  <h3 className="text-sm font-semibold text-white/70 truncate">{col}</h3>
                  <div className="flex items-center gap-1 shrink-0">
                    <span className="text-[11px] text-white/30 bg-white/5 px-1.5 py-0.5 rounded-full">{byColumn[col]?.length || 0}</span>
                    <button onClick={() => startEdit(col)} className="text-white/30 hover:text-white/70 p-0.5" title="Rename column">
                      <Pencil size={12} />
                    </button>
                    {columns.length > 1 && (
                      <button onClick={() => handleDelete(col)} className="text-white/30 hover:text-red-400 p-0.5" title="Delete column">
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
            <div className="flex-1 space-y-2.5 overflow-y-auto min-h-[100px]">
              <AnimatePresence initial={false}>
                {(byColumn[col] || []).map((t) => (
                  <motion.div key={t.id} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.15 }}>
                    <TaskCard
                      task={t}
                      onEdit={onEditTask}
                      draggable
                      onDragStart={() => setDragId(t.id)}
                    />
                  </motion.div>
                ))}
              </AnimatePresence>
              {(byColumn[col] || []).length === 0 && (
                <div className="text-center text-[11px] text-white/20 py-8 border border-dashed border-white/10 rounded-xl">Drop tasks here</div>
              )}
            </div>
          </div>
        ))}

        <div className="w-64 shrink-0">
          {addingCol ? (
            <div className="card-surface rounded-xl2 p-3 flex gap-2">
              <input
                autoFocus
                value={newColName}
                onChange={(e) => setNewColName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && submitAddColumn()}
                placeholder="Column name…"
                className="input-select flex-1 text-xs"
              />
              <button onClick={submitAddColumn} className="text-accent-400"><Plus size={16} /></button>
              <button onClick={() => setAddingCol(false)} className="text-white/40"><X size={16} /></button>
            </div>
          ) : (
            <button
              onClick={() => setAddingCol(true)}
              className="w-full h-12 rounded-xl2 border-2 border-dashed border-white/10 text-white/30 hover:text-white/60 hover:border-white/20 text-sm flex items-center justify-center gap-1.5"
            >
              <Plus size={14} /> Add Column
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
