const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('taskflow', {
  window: {
    minimize: () => ipcRenderer.send('window:minimize'),
    maximize: () => ipcRenderer.send('window:maximize'),
    close: () => ipcRenderer.send('window:close'),
    hideToTray: () => ipcRenderer.send('window:hide-to-tray'),
  },
  db: {
    getAll: () => ipcRenderer.invoke('db:get-all'),
    saveAll: (data) => ipcRenderer.invoke('db:save-all', data),
  },
  tasks: {
    create: (task) => ipcRenderer.invoke('tasks:create', task),
    update: (id, patch) => ipcRenderer.invoke('tasks:update', id, patch),
    delete: (id) => ipcRenderer.invoke('tasks:delete', id),
    complete: (id) => ipcRenderer.invoke('tasks:complete', id),
  },
  habits: {
    create: (habit) => ipcRenderer.invoke('habits:create', habit),
    update: (id, patch) => ipcRenderer.invoke('habits:update', id, patch),
    delete: (id) => ipcRenderer.invoke('habits:delete', id),
    toggleToday: (id) => ipcRenderer.invoke('habits:toggle-today', id),
  },
  settings: {
    get: () => ipcRenderer.invoke('settings:get'),
    update: (patch) => ipcRenderer.invoke('settings:update', patch),
  },
  data: {
    exportJSON: () => ipcRenderer.invoke('export:json'),
    exportCSV: () => ipcRenderer.invoke('export:csv'),
    importJSON: (json) => ipcRenderer.invoke('import:json', json),
  },
  reminders: {
    snooze: (taskId, minutes) => ipcRenderer.invoke('reminders:snooze', taskId, minutes),
    onFired: (cb) => ipcRenderer.on('reminders:fired', (_e, due) => cb(due)),
    onOpenTask: (cb) => ipcRenderer.on('reminders:open-task', (_e, taskId) => cb(taskId)),
    onSnoozeAll: (cb) => ipcRenderer.on('reminders:snooze-all', (_e, minutes) => cb(minutes)),
  },
  nav: {
    onToday: (cb) => ipcRenderer.on('nav:today', () => cb()),
    onFocus: (cb) => ipcRenderer.on('nav:focus', () => cb()),
    onSettings: (cb) => ipcRenderer.on('nav:settings', () => cb()),
    onQuickAdd: (cb) => ipcRenderer.on('shortcut:quick-add', () => cb()),
  },
  app: {
    getVersion: () => ipcRenderer.invoke('app:get-version'),
  },
});
