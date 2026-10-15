const { app, BrowserWindow, Tray, Menu, ipcMain, Notification, nativeImage, globalShortcut, shell } = require('electron');
const path = require('path');
const Store = require('./store.cjs');

const isDev = process.env.NODE_ENV === 'development';
const RENDERER_URL = isDev
  ? 'http://localhost:5173'
  : `file://${path.join(__dirname, '..', 'dist-vite', 'index.html')}`;

let mainWindow = null;
let tray = null;
let isQuitting = false;

const store = new Store();

function getIconPath() {
  const iconName = process.platform === 'win32' ? 'icon.ico' : 'icon.png';
  const dev = path.join(__dirname, '..', 'build', iconName);
  return dev;
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1080,
    minHeight: 680,
    backgroundColor: '#0c0c14',
    frame: false,
    titleBarStyle: 'hidden',
    show: false,
    icon: getIconPath(),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  });

  mainWindow.loadURL(RENDERER_URL);

  mainWindow.once('ready-to-show', () => {
    const launchMinimized = store.getSettings().launchMinimized;
    if (!launchMinimized) {
      mainWindow.show();
    }
  });

  mainWindow.on('close', (e) => {
    const minimizeToTray = store.getSettings().minimizeToTray;
    if (!isQuitting && minimizeToTray) {
      e.preventDefault();
      mainWindow.hide();
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
}

function createTray() {
  const image = nativeImage.createFromPath(getIconPath());
  tray = new Tray(image.isEmpty() ? image : image.resize({ width: 16, height: 16 }));
  tray.setToolTip('TaskFlow');
  rebuildTrayMenu();
  tray.on('click', () => {
    if (mainWindow) {
      mainWindow.isVisible() ? mainWindow.focus() : mainWindow.show();
    }
  });
}

function rebuildTrayMenu(todaysCount = 0) {
  if (!tray) return;
  const contextMenu = Menu.buildFromTemplate([
    { label: 'Open TaskFlow', click: () => { mainWindow.show(); mainWindow.focus(); } },
    { label: 'Quick Add Task', click: () => { mainWindow.show(); mainWindow.webContents.send('shortcut:quick-add'); } },
    { label: `Today's Tasks (${todaysCount})`, click: () => { mainWindow.show(); mainWindow.webContents.send('nav:today'); } },
    { label: 'Start Focus Mode', click: () => { mainWindow.show(); mainWindow.webContents.send('nav:focus'); } },
    { type: 'separator' },
    { label: 'Snooze All Reminders (10m)', click: () => { mainWindow.webContents.send('reminders:snooze-all', 10); } },
    { label: 'Settings', click: () => { mainWindow.show(); mainWindow.webContents.send('nav:settings'); } },
    { type: 'separator' },
    { label: 'Exit', click: () => { isQuitting = true; app.quit(); } },
  ]);
  tray.setContextMenu(contextMenu);
}

function registerShortcuts() {
  globalShortcut.register('Alt+CommandOrControl+T', () => {
    if (!mainWindow) return;
    mainWindow.isVisible() ? mainWindow.hide() : mainWindow.show();
  });
}

// ---- Reminder engine: polls due reminders every 15s, survives minimize-to-tray ----
function startReminderEngine() {
  setInterval(() => {
    try {
      const due = store.pullDueReminders();
      due.forEach((reminder) => fireReminder(reminder));
      if (due.length && mainWindow) {
        mainWindow.webContents.send('reminders:fired', due);
      }
    } catch (err) {
      console.error('Reminder engine error:', err);
    }
  }, 15000);
}

function fireReminder(reminder) {
  if (!Notification.isSupported()) return;
  const n = new Notification({
    title: reminder.title || 'TaskFlow Reminder',
    body: reminder.body || 'You have a task due.',
    icon: getIconPath(),
    silent: !store.getSettings().soundEffects,
  });
  n.on('click', () => {
    if (mainWindow) {
      mainWindow.show();
      mainWindow.webContents.send('reminders:open-task', reminder.taskId);
    }
  });
  n.show();
}

app.whenReady().then(() => {
  createWindow();
  createTray();
  registerShortcuts();
  startReminderEngine();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
    else mainWindow.show();
  });
});

app.on('before-quit', () => { isQuitting = true; });

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin' && isQuitting) app.quit();
});

app.on('will-quit', () => {
  globalShortcut.unregisterAll();
});

// -------------------- IPC: window controls --------------------
ipcMain.on('window:minimize', () => mainWindow?.minimize());
ipcMain.on('window:maximize', () => {
  if (!mainWindow) return;
  mainWindow.isMaximized() ? mainWindow.unmaximize() : mainWindow.maximize();
});
ipcMain.on('window:close', () => mainWindow?.close());
ipcMain.on('window:hide-to-tray', () => mainWindow?.hide());

// -------------------- IPC: data store (tasks, habits, settings, analytics) --------------------
ipcMain.handle('db:get-all', () => store.getAll());
ipcMain.handle('db:save-all', (_e, data) => store.saveAll(data));

ipcMain.handle('tasks:create', (_e, task) => store.createTask(task));
ipcMain.handle('tasks:update', (_e, id, patch) => store.updateTask(id, patch));
ipcMain.handle('tasks:delete', (_e, id) => store.deleteTask(id));
ipcMain.handle('tasks:complete', (_e, id) => store.completeTask(id));

ipcMain.handle('habits:create', (_e, habit) => store.createHabit(habit));
ipcMain.handle('habits:update', (_e, id, patch) => store.updateHabit(id, patch));
ipcMain.handle('habits:delete', (_e, id) => store.deleteHabit(id));
ipcMain.handle('habits:toggle-today', (_e, id) => store.toggleHabitToday(id));

ipcMain.handle('settings:get', () => store.getSettings());
ipcMain.handle('settings:update', (_e, patch) => {
  const updated = store.updateSettings(patch);
  rebuildTrayMenu();
  return updated;
});

ipcMain.handle('export:json', () => store.exportJSON());
ipcMain.handle('export:csv', () => store.exportCSV());
ipcMain.handle('import:json', (_e, json) => store.importJSON(json));

ipcMain.handle('reminders:snooze', (_e, taskId, minutes) => store.snoozeReminder(taskId, minutes));

ipcMain.handle('app:get-version', () => app.getVersion());
