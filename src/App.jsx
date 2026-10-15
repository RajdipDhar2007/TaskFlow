import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import TitleBar from '@/components/common/TitleBar';
import Sidebar from '@/components/common/Sidebar';
import CommandPalette from '@/components/common/CommandPalette';
import Onboarding from '@/components/common/Onboarding';
import ErrorBoundary from '@/components/common/ErrorBoundary';
import { Toast, Confetti } from '@/components/common/Toast';
import TaskModal from '@/components/tasks/TaskModal';
import Dashboard from '@/pages/Dashboard';
import Tasks from '@/pages/Tasks';
import CalendarPage from '@/pages/Calendar';
import Kanban from '@/pages/Kanban';
import Analytics from '@/pages/Analytics';
import Focus from '@/pages/Focus';
import Habits from '@/pages/Habits';
import SettingsPage from '@/pages/Settings';
import About from '@/pages/About';
import { useStore, bridge } from '@/store/useStore';
import { applyAccentColor } from '@/lib/theme';

const PAGES = {
  dashboard: Dashboard, tasks: Tasks, calendar: CalendarPage, kanban: Kanban,
  analytics: Analytics, focus: Focus, habits: Habits, settings: SettingsPage, about: About,
};

export default function App() {
  const hydrate = useStore((s) => s.hydrate);
  const loaded = useStore((s) => s.loaded);
  const settings = useStore((s) => s.settings);
  const toast = useStore((s) => s.toast);
  const clearToast = useStore((s) => s.clearToast);
  const confettiTrigger = useStore((s) => s.confettiTrigger);

  const [page, setPage] = useState('dashboard');
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  const openNewTask = () => { setEditingTask(null); setModalOpen(true); };
  const openEditTask = (task) => { setEditingTask(task); setModalOpen(true); };

  useEffect(() => { hydrate(); }, [hydrate]);

  useEffect(() => {
    function onKey(e) {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key.toLowerCase() === 'k') { e.preventDefault(); setPaletteOpen((p) => !p); }
      if (mod && e.key.toLowerCase() === 'n') { e.preventDefault(); openNewTask(); }
      if (mod && e.key === ',') { e.preventDefault(); setPage('settings'); }
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Register Electron/tray IPC listeners exactly ONCE. The previous version
  // depended on [tasks], so every single task/habit change re-ran this effect
  // and added a brand new set of ipcRenderer listeners on top of the old ones
  // — nothing ever unsubscribed. After a handful of edits, dozens of stacked
  // handlers were all firing on every tray/reminder event, each doing its own
  // setState, which is exactly what made the app bog down and feel "stuck"
  // shortly after making changes. Reading tasks via getState() inside the
  // handler (instead of closing over the `tasks` prop) keeps it fresh without
  // needing tasks in the dependency array at all.
  useEffect(() => {
    bridge.nav.onToday(() => setPage('tasks'));
    bridge.nav.onFocus(() => setPage('focus'));
    bridge.nav.onSettings(() => setPage('settings'));
    bridge.nav.onQuickAdd(() => openNewTask());
    bridge.reminders.onOpenTask((taskId) => {
      const t = useStore.getState().tasks.find((x) => x.id === taskId);
      if (t) { setEditingTask(t); setModalOpen(true); }
      setPage('tasks');
    });
    // Electron's ipcRenderer.on has no built-in "off by callback ref" cleanup
    // exposed through the preload bridge, so this intentionally only runs
    // once for the life of the window (empty deps) rather than trying (and
    // failing) to tear down and re-subscribe on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the whole UI re-colored to whatever accent the user picks in
  // Settings — this is what actually makes the accent color customizer work,
  // by writing the CSS variables Tailwind's palette reads from.
  useEffect(() => {
    applyAccentColor(settings.accentColor || '#7c5cff');
  }, [settings.accentColor]);

  // Ambient cursor spotlight: track the pointer with a ref + rAF throttle and
  // write straight to a CSS variable, never through React state, so moving
  // the mouse never causes a re-render.
  const rafRef = useRef(null);
  useEffect(() => {
    function onMove(e) {
      if (rafRef.current) return;
      rafRef.current = requestAnimationFrame(() => {
        document.documentElement.style.setProperty('--cursor-x', `${e.clientX}px`);
        document.documentElement.style.setProperty('--cursor-y', `${e.clientY}px`);
        rafRef.current = null;
      });
    }
    window.addEventListener('mousemove', onMove);
    return () => {
      window.removeEventListener('mousemove', onMove);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, []);

  const motionClass = settings.reducedMotion ? 'reduced-motion' : '';

  const Page = PAGES[page] || Dashboard;

  if (!loaded) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-black">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
          className="w-8 h-8 border-2 border-accent-500 border-t-transparent rounded-full"
        />
      </div>
    );
  }

  return (
    <div className={`h-screen w-screen flex flex-col overflow-hidden bg-grain theme-amoled ${motionClass}`}>
      <div className="cursor-glow" />
      <TitleBar />
      <div className="flex-1 flex overflow-hidden relative z-[2]">
        <Sidebar page={page} setPage={setPage} openSearch={() => setPaletteOpen(true)} />
        <main className="flex-1 overflow-y-auto relative">
          <AnimatePresence mode="wait">
            <motion.div
              key={page}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
              className="min-h-full"
            >
              <ErrorBoundary resetKey={page}>
                <Page onEditTask={openEditTask} onNewTask={openNewTask} />
              </ErrorBoundary>
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <TaskModal open={modalOpen} onClose={() => setModalOpen(false)} editingTask={editingTask} />
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} setPage={setPage} onNewTask={openNewTask} />
      <Toast toast={toast} onClear={clearToast} />
      <Confetti trigger={confettiTrigger} />

      {loaded && !settings.onboardingComplete && <Onboarding onDone={() => {}} />}
    </div>
  );
}
