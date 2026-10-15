const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');

let appModule;
try {
  appModule = require('electron').app;
} catch (e) {
  appModule = null;
}

function uid() {
  return crypto.randomBytes(8).toString('hex') + '-' + Date.now().toString(36);
}

function todayKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

const DEFAULT_SETTINGS = {
  userName: '',
  theme: 'amoled',
  accentColor: '#7c5cff',
  animationIntensity: 'full',
  soundEffects: true,
  confetti: true,
  gamification: true,
  reducedMotion: false,
  defaultPriority: 'medium',
  defaultReminderMinutesBefore: 10,
  firstDayOfWeek: 'monday',
  timeFormat: '24h',
  startWithWindows: false,
  minimizeToTray: true,
  launchMinimized: false,
  onboardingComplete: false,
  pomodoro: { work: 25, shortBreak: 5, longBreak: 15, sessionsBeforeLongBreak: 4 },
};

const DEFAULT_DATA = {
  version: 1,
  tasks: [],
  habits: [],
  achievements: [],
  gamification: { xp: 0, level: 1, streak: 0, lastCompletionDate: null, totalCompleted: 0 },
  settings: DEFAULT_SETTINGS,
  columns: ['Backlog', 'To Do', 'In Progress', 'Completed'],
};

const ACHIEVEMENT_DEFS = [
  { id: 'first_task', name: 'First Task', desc: 'Complete your first task', check: (d) => d.gamification.totalCompleted >= 1 },
  { id: 'ten_tasks', name: '10 Tasks Completed', desc: 'Complete 10 tasks', check: (d) => d.gamification.totalCompleted >= 10 },
  { id: 'hundred_tasks', name: '100 Tasks Completed', desc: 'Complete 100 tasks', check: (d) => d.gamification.totalCompleted >= 100 },
  { id: 'streak_7', name: '7 Day Streak', desc: 'Keep a 7 day streak', check: (d) => d.gamification.streak >= 7 },
  { id: 'streak_30', name: '30 Day Streak', desc: 'Keep a 30 day streak', check: (d) => d.gamification.streak >= 30 },
  { id: 'productivity_master', name: 'Productivity Master', desc: 'Reach level 10', check: (d) => d.gamification.level >= 10 },
];

class Store {
  constructor() {
    const userDataDir = appModule ? appModule.getPath('userData') : path.join(os.tmpdir(), 'TaskFlow');
    if (!fs.existsSync(userDataDir)) fs.mkdirSync(userDataDir, { recursive: true });
    this.filePath = path.join(userDataDir, 'taskflow-data.json');
    this.data = this._load();
  }

  _load() {
    try {
      if (fs.existsSync(this.filePath)) {
        const raw = fs.readFileSync(this.filePath, 'utf-8');
        const parsed = JSON.parse(raw);
        return { ...structuredClone(DEFAULT_DATA), ...parsed, settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) } };
      }
    } catch (err) {
      console.error('Failed to read TaskFlow data, backing up corrupted file and starting fresh:', err);
      try {
        if (fs.existsSync(this.filePath)) fs.copyFileSync(this.filePath, this.filePath + '.corrupt-' + Date.now());
      } catch (_) {}
    }
    return structuredClone(DEFAULT_DATA);
  }

  _persist() {
    try {
      const tmp = this.filePath + '.tmp';
      fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2), 'utf-8');
      fs.renameSync(tmp, this.filePath);
    } catch (err) {
      console.error('Failed to persist TaskFlow data:', err);
    }
  }

  getAll() { return this.data; }

  saveAll(data) {
    this.data = { ...this.data, ...data };
    this._persist();
    return this.data;
  }

  getSettings() { return this.data.settings; }

  updateSettings(patch) {
    this.data.settings = { ...this.data.settings, ...patch };
    this._persist();
    return this.data.settings;
  }

  // ---------------- Tasks ----------------
  createTask(task) {
    const now = new Date().toISOString();
    const newTask = {
      id: uid(),
      title: '',
      description: '',
      category: 'General',
      priority: 'medium',
      dueDate: null,
      dueTime: null,
      reminderMinutesBefore: null,
      recurrence: 'none',
      status: 'todo',
      column: 'To Do',
      completed: false,
      subtasks: [],
      notes: '',
      tags: [],
      estimatedMinutes: null,
      actualMinutes: null,
      createdAt: now,
      completedAt: null,
      snoozedUntil: null,
      archived: false,
      ...task,
    };
    this.data.tasks.push(newTask);
    this._persist();
    return newTask;
  }

  updateTask(id, patch) {
    const idx = this.data.tasks.findIndex((t) => t.id === id);
    if (idx === -1) return null;
    this.data.tasks[idx] = { ...this.data.tasks[idx], ...patch };
    this._persist();
    return this.data.tasks[idx];
  }

  deleteTask(id) {
    this.data.tasks = this.data.tasks.filter((t) => t.id !== id);
    this._persist();
    return true;
  }

  completeTask(id) {
    const task = this.data.tasks.find((t) => t.id === id);
    if (!task) return null;
    const wasCompleted = task.completed;
    task.completed = !wasCompleted;
    task.completedAt = task.completed ? new Date().toISOString() : null;
    task.column = task.completed ? 'Completed' : task.column === 'Completed' ? 'To Do' : task.column;

    if (task.completed && !wasCompleted) {
      this._applyGamification(task);
      if (task.recurrence && task.recurrence !== 'none') {
        this._spawnNextRecurrence(task);
      }
    } else if (!task.completed && wasCompleted) {
      this.data.gamification.totalCompleted = Math.max(0, this.data.gamification.totalCompleted - 1);
    }
    this._persist();
    return { task, gamification: this.data.gamification, newAchievements: this._checkAchievements() };
  }

  _spawnNextRecurrence(task) {
    if (!task.dueDate) return;
    const d = new Date(task.dueDate);
    if (task.recurrence === 'daily') d.setDate(d.getDate() + 1);
    else if (task.recurrence === 'weekly') d.setDate(d.getDate() + 7);
    else if (task.recurrence === 'monthly') d.setMonth(d.getMonth() + 1);
    else return;
    // Drop id/timestamps entirely (rather than setting them to undefined) so
    // createTask's own defaults (a fresh uid, fresh createdAt) actually apply —
    // spreading `id: undefined` was overwriting the generated id and causing
    // every recurrence of a task to share the same (undefined) id.
    const { id: _oldId, createdAt: _oldCreatedAt, ...rest } = task;
    this.createTask({
      ...rest,
      completed: false,
      completedAt: null,
      dueDate: d.toISOString().slice(0, 10),
    });
  }

  _applyGamification(task) {
    const g = this.data.gamification;
    let xp = 10;
    if (task.priority === 'high') xp += 15;
    else if (task.priority === 'medium') xp += 5;
    g.xp += xp;
    g.totalCompleted += 1;

    const today = todayKey();
    if (g.lastCompletionDate !== today) {
      const yesterday = todayKey(new Date(Date.now() - 86400000));
      g.streak = g.lastCompletionDate === yesterday ? g.streak + 1 : 1;
      g.lastCompletionDate = today;
    }
    const xpForNextLevel = g.level * 100;
    while (g.xp >= xpForNextLevel) {
      g.xp -= xpForNextLevel;
      g.level += 1;
    }
  }

  _checkAchievements() {
    const unlockedIds = new Set(this.data.achievements.map((a) => a.id));
    const newlyUnlocked = [];
    ACHIEVEMENT_DEFS.forEach((def) => {
      if (!unlockedIds.has(def.id) && def.check(this.data)) {
        const record = { id: def.id, name: def.name, desc: def.desc, unlockedAt: new Date().toISOString() };
        this.data.achievements.push(record);
        newlyUnlocked.push(record);
      }
    });
    if (newlyUnlocked.length) this._persist();
    return newlyUnlocked;
  }

  // ---------------- Habits ----------------
  createHabit(habit) {
    const newHabit = {
      id: uid(),
      name: '',
      icon: '✅',
      createdAt: new Date().toISOString(),
      completions: {}, // { 'YYYY-MM-DD': true }
      ...habit,
    };
    this.data.habits.push(newHabit);
    this._persist();
    return newHabit;
  }

  updateHabit(id, patch) {
    const idx = this.data.habits.findIndex((h) => h.id === id);
    if (idx === -1) return null;
    this.data.habits[idx] = { ...this.data.habits[idx], ...patch };
    this._persist();
    return this.data.habits[idx];
  }

  deleteHabit(id) {
    this.data.habits = this.data.habits.filter((h) => h.id !== id);
    this._persist();
    return true;
  }

  toggleHabitToday(id) {
    const habit = this.data.habits.find((h) => h.id === id);
    if (!habit) return null;
    const key = todayKey();
    habit.completions[key] = !habit.completions[key];
    if (!habit.completions[key]) delete habit.completions[key];
    this._persist();
    return habit;
  }

  // ---------------- Reminders ----------------
  pullDueReminders() {
    const now = Date.now();
    const due = [];
    this.data.tasks.forEach((task) => {
      if (task.completed || task.archived) return;
      if (!task.dueDate || !task.reminderMinutesBefore) return;
      if (task._reminderFired) return;
      const dueMoment = new Date(`${task.dueDate}T${task.dueTime || '09:00'}:00`).getTime();
      const remindAt = dueMoment - task.reminderMinutesBefore * 60000;
      const effectiveRemindAt = task.snoozedUntil ? new Date(task.snoozedUntil).getTime() : remindAt;
      if (now >= effectiveRemindAt && now < dueMoment + 3600000) {
        task._reminderFired = true;
        task.snoozedUntil = null;
        due.push({ taskId: task.id, title: task.title, body: `Due ${task.dueTime || ''} — ${task.category || ''}`.trim() });
      }
    });
    if (due.length) this._persist();
    return due;
  }

  snoozeReminder(taskId, minutes) {
    const task = this.data.tasks.find((t) => t.id === taskId);
    if (!task) return null;
    task._reminderFired = false;
    task.snoozedUntil = new Date(Date.now() + minutes * 60000).toISOString();
    this._persist();
    return task;
  }

  // ---------------- Import / Export ----------------
  exportJSON() {
    return JSON.stringify(this.data, null, 2);
  }

  exportCSV() {
    const rows = [
      ['Title', 'Description', 'Category', 'Priority', 'Due Date', 'Due Time', 'Status', 'Completed', 'Tags'],
      ...this.data.tasks.map((t) => [
        t.title, t.description, t.category, t.priority, t.dueDate || '', t.dueTime || '',
        t.column, t.completed ? 'Yes' : 'No', (t.tags || []).join('|'),
      ]),
    ];
    return rows.map((r) => r.map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  }

  importJSON(json) {
    try {
      const parsed = typeof json === 'string' ? JSON.parse(json) : json;
      this.data = { ...structuredClone(DEFAULT_DATA), ...parsed, settings: { ...DEFAULT_SETTINGS, ...(parsed.settings || {}) } };
      this._persist();
      return { success: true };
    } catch (err) {
      return { success: false, error: String(err) };
    }
  }
}

module.exports = Store;
