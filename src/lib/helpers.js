export const PRIORITY_COLORS = {
  high: { text: 'text-danger', bg: 'bg-danger/15', ring: 'ring-danger/30', dot: 'bg-danger' },
  medium: { text: 'text-warning', bg: 'bg-warning/15', ring: 'ring-warning/30', dot: 'bg-warning' },
  low: { text: 'text-success', bg: 'bg-success/15', ring: 'ring-success/30', dot: 'bg-success' },
};

export const CATEGORY_EMOJI = {
  General: '🗂️', Work: '💼', Study: '📚', Health: '💪', Personal: '🌱', Finance: '💰', Home: '🏠',
};

export function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

// Local (not UTC) YYYY-MM-DD key — toISOString() shifts to UTC and rolls the
// date over in timezones ahead of UTC, which caused "today" and task drop
// dates to land on the wrong day. Always use this instead of toISOString()
// when deriving a calendar/date key from a Date object.
export function localDateKey(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isToday(dateStr) {
  if (!dateStr) return false;
  return dateStr === localDateKey();
}

export function isOverdue(task) {
  if (!task.dueDate || task.completed) return false;
  const due = new Date(`${task.dueDate}T${task.dueTime || '23:59'}:00`);
  return due.getTime() < Date.now();
}

export function greeting() {
  const h = new Date().getHours();
  if (h < 5) return 'Burning the midnight oil';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  if (h < 21) return 'Good evening';
  return 'Welcome back';
}

export function xpForLevel(level) {
  return level * 100;
}

export function monthMatrix(year, month, firstDayOfWeek = 'monday') {
  const first = new Date(year, month, 1);
  const startOffset = firstDayOfWeek === 'monday' ? (first.getDay() + 6) % 7 : first.getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(new Date(year, month, d));
  while (cells.length % 7 !== 0) cells.push(null);
  return cells;
}

export function uid() {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function heatColor(count) {
  if (!count) return 'bg-base-700/60';
  if (count === 1) return 'bg-accent-900';
  if (count <= 3) return 'bg-accent-700';
  if (count <= 6) return 'bg-accent-500';
  return 'bg-accent-300';
}
