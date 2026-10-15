import { create } from 'zustand';

// Fallback bridge so the UI still works if previewed in a plain browser (dev-only safety net).
function makeBrowserFallbackBridge() {
  const KEY = 'taskflow-fallback-data';
  const load = () => {
    try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch { return null; }
  };
  const save = (data) => localStorage.setItem(KEY, JSON.stringify(data));
  let data = load() || {
    version: 1, tasks: [], habits: [], achievements: [],
    gamification: { xp: 0, level: 1, streak: 0, lastCompletionDate: null, totalCompleted: 0 },
    settings: {
      userName: '', theme: 'amoled', accentColor: '#7c5cff', animationIntensity: 'full', soundEffects: true,
      confetti: true, gamification: true, reducedMotion: false, defaultPriority: 'medium',
      defaultReminderMinutesBefore: 10, firstDayOfWeek: 'monday', timeFormat: '24h',
      startWithWindows: false, minimizeToTray: true, launchMinimized: false, onboardingComplete: false,
      pomodoro: { work: 25, shortBreak: 5, longBreak: 15, sessionsBeforeLongBreak: 4 },
    },
    columns: ['Backlog', 'To Do', 'In Progress', 'Completed'],
  };
  const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
  // Mirror real IPC semantics: ipcRenderer.invoke() results are always
  // structured-cloned across the process boundary in the real Electron
  // bridge, so the renderer never shares object/array references with the
  // main process's store. This fallback previously handed back live
  // references into its own `data` object, which is what let its own
  // later in-place mutations (push, property writes) silently leak into
  // whatever had already captured that reference — clone everything in
  // and out so this fallback behaves the same way the real bridge does.
  const clone = (x) => JSON.parse(JSON.stringify(x));
  return {
    window: { minimize() {}, maximize() {}, close() {}, hideToTray() {} },
    db: { getAll: async () => clone(data), saveAll: async (d) => { data = { ...data, ...clone(d) }; save(data); return clone(data); } },
    tasks: {
      create: async (task) => {
        const t = { id: uid(), completed: false, subtasks: [], tags: [], column: 'To Do', createdAt: new Date().toISOString(), ...task };
        data = { ...data, tasks: [...data.tasks, t] }; save(data); return clone(t);
      },
      update: async (id, patch) => {
        const i = data.tasks.findIndex((t) => t.id === id);
        if (i === -1) return null;
        const updated = { ...data.tasks[i], ...patch };
        data = { ...data, tasks: data.tasks.map((t, idx) => (idx === i ? updated : t)) };
        save(data); return clone(updated);
      },
      delete: async (id) => { data = { ...data, tasks: data.tasks.filter((t) => t.id !== id) }; save(data); return true; },
      complete: async (id) => {
        const existing = data.tasks.find((x) => x.id === id);
        if (!existing) return null;
        const completed = !existing.completed;
        const t = { ...existing, completed, completedAt: completed ? new Date().toISOString() : null, column: completed ? 'Completed' : 'To Do' };
        const gamification = { ...data.gamification };
        if (completed) {
          gamification.xp += 10;
          gamification.totalCompleted += 1;
        }
        data = { ...data, tasks: data.tasks.map((x) => (x.id === id ? t : x)), gamification };
        save(data);
        return { task: clone(t), gamification: clone(gamification), newAchievements: [] };
      },
    },
    habits: {
      create: async (h) => { const nh = { id: uid(), completions: {}, ...h }; data = { ...data, habits: [...data.habits, nh] }; save(data); return clone(nh); },
      update: async (id, patch) => {
        const i = data.habits.findIndex((h) => h.id === id);
        if (i === -1) return null;
        const updated = { ...data.habits[i], ...patch };
        data = { ...data, habits: data.habits.map((h, idx) => (idx === i ? updated : h)) };
        save(data); return clone(updated);
      },
      delete: async (id) => { data = { ...data, habits: data.habits.filter((h) => h.id !== id) }; save(data); return true; },
      toggleToday: async (id) => {
        const existing = data.habits.find((x) => x.id === id);
        if (!existing) return null;
        const now = new Date();
        const key = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
        const completions = { ...existing.completions };
        if (completions[key]) delete completions[key]; else completions[key] = true;
        const updated = { ...existing, completions };
        data = { ...data, habits: data.habits.map((h) => (h.id === id ? updated : h)) };
        save(data); return clone(updated);
      },
    },
    settings: {
      get: async () => clone(data.settings),
      update: async (patch) => { data = { ...data, settings: { ...data.settings, ...patch } }; save(data); return clone(data.settings); },
    },
    data: {
      exportJSON: async () => JSON.stringify(data, null, 2),
      exportCSV: async () => '',
      importJSON: async (json) => { try { data = JSON.parse(json); save(data); return { success: true }; } catch (e) { return { success: false }; } },
    },
    reminders: { snooze: async () => {}, onFired: () => {}, onOpenTask: () => {}, onSnoozeAll: () => {} },
    nav: { onToday: () => {}, onFocus: () => {}, onSettings: () => {}, onQuickAdd: () => {} },
    app: { getVersion: async () => '1.0.0-dev' },
  };
}

export const bridge = typeof window !== 'undefined' && window.taskflow ? window.taskflow : makeBrowserFallbackBridge();

export const useStore = create((set, get) => ({
  loaded: false,
  tasks: [],
  habits: [],
  achievements: [],
  gamification: { xp: 0, level: 1, streak: 0, lastCompletionDate: null, totalCompleted: 0 },
  settings: {},
  columns: ['Backlog', 'To Do', 'In Progress', 'Completed'],
  toast: null, // { type: 'achievement'|'levelup'|'info', message }
  confettiTrigger: 0,

  async hydrate() {
    const data = await bridge.db.getAll();
    // IMPORTANT: never store the bridge's own arrays/objects by reference.
    // The dev/browser fallback bridge (used if the Electron preload bridge
    // isn't available for any reason) keeps its data in a plain mutable
    // object and later mutates those same arrays in place (push/property
    // writes) when tasks are created/completed. If we hand that reference
    // straight to Zustand, those in-place mutations silently "leak" into
    // this store's state without going through `set`, so the next real
    // `set` call (e.g. createTask's own `set`) ends up appending on top of
    // an array that was already mutated — producing two entries with the
    // same id/key. That duplicate-key state is what was corrupting the UI
    // (React explicitly does not guarantee correct behavior with duplicate
    // keys), which is what eventually surfaced as a blank page after a
    // later action like delete. Always copy on the way in.
    set({
      tasks: [...(data.tasks || [])],
      habits: [...(data.habits || [])],
      achievements: [...(data.achievements || [])],
      gamification: data.gamification ? { ...data.gamification } : get().gamification,
      settings: data.settings ? { ...data.settings } : {},
      columns: data.columns ? [...data.columns] : get().columns,
      loaded: true,
    });
  },

  async createTask(task) {
    const t = await bridge.tasks.create(task);
    // Defensive de-dupe: if a task with this id already made it into state
    // (see the hydrate note above), replace it instead of appending a
    // second copy so we can never end up with duplicate React keys.
    set((s) => ({
      tasks: s.tasks.some((x) => x.id === t.id)
        ? s.tasks.map((x) => (x.id === t.id ? t : x))
        : [...s.tasks, t],
    }));
    return t;
  },

  async updateTask(id, patch) {
    const t = await bridge.tasks.update(id, patch);
    set((s) => ({ tasks: s.tasks.map((x) => (x.id === id ? t : x)) }));
    return t;
  },

  async deleteTask(id) {
    await bridge.tasks.delete(id);
    set((s) => ({ tasks: s.tasks.filter((x) => x.id !== id) }));
  },

  async completeTask(id) {
    const res = await bridge.tasks.complete(id);
    if (!res) return;
    set((s) => ({
      tasks: s.tasks.map((x) => (x.id === id ? res.task : x)),
      gamification: res.gamification || s.gamification,
    }));
    if (res.task.completed && get().settings.confetti !== false) {
      set((s) => ({ confettiTrigger: s.confettiTrigger + 1 }));
    }
    if (res.newAchievements && res.newAchievements.length) {
      set((s) => ({
        achievements: [...s.achievements, ...res.newAchievements],
        toast: { type: 'achievement', message: `Achievement unlocked: ${res.newAchievements[0].name}` },
      }));
    }
  },

  async duplicateTask(id) {
    const orig = get().tasks.find((t) => t.id === id);
    if (!orig) return;
    const { id: _drop, createdAt, completedAt, ...rest } = orig;
    await get().createTask({ ...rest, title: `${orig.title} (copy)`, completed: false, completedAt: null });
  },

  async archiveTask(id) {
    await get().updateTask(id, { archived: true });
  },

  async moveTaskToColumn(id, column) {
    await get().updateTask(id, { column, completed: column === 'Completed' });
  },

  async addColumn(name) {
    const trimmed = (name || '').trim();
    if (!trimmed || get().columns.includes(trimmed)) return;
    const updated = [...get().columns, trimmed];
    await bridge.db.saveAll({ columns: updated });
    set({ columns: updated });
  },

  async renameColumn(oldName, newName) {
    const trimmed = (newName || '').trim();
    if (!trimmed || oldName === trimmed) return;
    if (get().columns.includes(trimmed)) return;
    const updatedColumns = get().columns.map((c) => (c === oldName ? trimmed : c));
    const affected = get().tasks.filter((t) => t.column === oldName);
    await bridge.db.saveAll({ columns: updatedColumns });
    await Promise.all(affected.map((t) => bridge.tasks.update(t.id, { column: trimmed })));
    set((s) => ({
      columns: updatedColumns,
      tasks: s.tasks.map((t) => (t.column === oldName ? { ...t, column: trimmed } : t)),
    }));
  },

  async deleteColumn(name) {
    const updatedColumns = get().columns.filter((c) => c !== name);
    if (!updatedColumns.length) return;
    const fallback = updatedColumns[0];
    const affected = get().tasks.filter((t) => t.column === name);
    await bridge.db.saveAll({ columns: updatedColumns });
    await Promise.all(affected.map((t) => bridge.tasks.update(t.id, { column: fallback })));
    set((s) => ({
      columns: updatedColumns,
      tasks: s.tasks.map((t) => (t.column === name ? { ...t, column: fallback } : t)),
    }));
  },

  async createHabit(habit) {
    const h = await bridge.habits.create(habit);
    set((s) => ({ habits: [...s.habits, h] }));
  },

  async deleteHabit(id) {
    await bridge.habits.delete(id);
    set((s) => ({ habits: s.habits.filter((h) => h.id !== id) }));
  },

  async toggleHabitToday(id) {
    const h = await bridge.habits.toggleToday(id);
    set((s) => ({ habits: s.habits.map((x) => (x.id === id ? h : x)) }));
  },

  async updateSettings(patch) {
    const s = await bridge.settings.update(patch);
    set({ settings: s });
  },

  clearToast() { set({ toast: null }); },
}));
