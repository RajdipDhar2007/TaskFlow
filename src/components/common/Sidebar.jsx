import {
  LayoutDashboard, ListChecks, CalendarDays, Kanban, BarChart3,
  Timer, Flame, Settings as SettingsIcon, Info, Search,
} from 'lucide-react';
import { motion } from 'framer-motion';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'tasks', label: 'Tasks', icon: ListChecks },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'kanban', label: 'Kanban', icon: Kanban },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'focus', label: 'Focus Mode', icon: Timer },
  { id: 'habits', label: 'Habits', icon: Flame },
];

const BOTTOM_ITEMS = [
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
  { id: 'about', label: 'About', icon: Info },
];

export default function Sidebar({ page, setPage, openSearch }) {
  return (
    <div className="w-60 shrink-0 h-full flex flex-col glass border-r border-white/5 pt-4">
      <div className="px-4 mb-4">
        <button
          onClick={openSearch}
          className="no-drag w-full flex items-center gap-2 px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 transition-colors text-sm text-white/50"
        >
          <Search size={15} />
          <span className="flex-1 text-left">Search…</span>
          <kbd className="text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-white/40">Ctrl K</kbd>
        </button>
      </div>

      <nav className="flex-1 px-3 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => (
          <NavButton key={item.id} item={item} active={page === item.id} onClick={() => setPage(item.id)} />
        ))}
      </nav>

      <div className="px-3 pb-2 space-y-1 border-t border-white/5 pt-2">
        {BOTTOM_ITEMS.map((item) => (
          <NavButton key={item.id} item={item} active={page === item.id} onClick={() => setPage(item.id)} />
        ))}
      </div>

      <div className="px-4 py-4 text-center border-t border-white/5">
        <div className="text-[10px] uppercase tracking-[0.2em] text-white/30 mb-1">A</div>
        <div className="gold-text text-sm">RAJDIP DHAR</div>
        <div className="text-[10px] uppercase tracking-[0.2em] text-white/30 mt-1">Project</div>
      </div>
    </div>
  );
}

function NavButton({ item, active, onClick }) {
  const Icon = item.icon;
  return (
    <button
      onClick={onClick}
      className={`no-drag relative w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors ${
        active ? 'text-white' : 'text-white/50 hover:text-white/80 hover:bg-white/5'
      }`}
    >
      {active && (
        <motion.div
          layoutId="nav-active-pill"
          className="absolute inset-0 bg-gradient-to-r from-accent-600/80 to-accent-500/40 rounded-xl shadow-glow"
          transition={{ type: 'spring', bounce: 0.25, duration: 0.5 }}
        />
      )}
      <Icon size={17} className="relative z-10" />
      <span className="relative z-10 font-medium">{item.label}</span>
    </button>
  );
}
