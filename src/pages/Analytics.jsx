import { useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid,
  BarChart, Bar, PieChart, Pie, Cell, Legend,
} from 'recharts';
import { Flame, Timer, Target } from 'lucide-react';
import { useStore } from '@/store/useStore';
import TiltCard from '@/components/common/TiltCard';
import { localDateKey } from '@/lib/helpers';

const COLORS = ['#7c5cff', '#3ddc97', '#f4c95d', '#ff5c7c', '#8f6cff', '#4a25b8'];

export default function Analytics() {
  const tasks = useStore((s) => s.tasks);
  const gamification = useStore((s) => s.gamification);

  const dailyCompletion = useMemo(() => {
    const days = Array.from({ length: 14 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (13 - i));
      return localDateKey(d);
    });
    return days.map((key) => ({
      date: key.slice(5),
      completed: tasks.filter((t) => t.completed && t.completedAt && localDateKey(new Date(t.completedAt)) === key).length,
    }));
  }, [tasks]);

  const weeklyBar = useMemo(() => {
    const weeks = Array.from({ length: 6 }, (_, i) => i);
    const now = new Date();
    return weeks.map((w) => {
      const start = new Date(now);
      start.setDate(start.getDate() - (5 - w) * 7 - now.getDay());
      const end = new Date(start);
      end.setDate(end.getDate() + 7);
      const count = tasks.filter((t) => {
        if (!t.completed || !t.completedAt) return false;
        const d = new Date(t.completedAt);
        return d >= start && d < end;
      }).length;
      return { week: `W${w + 1}`, completed: count };
    });
  }, [tasks]);

  const categoryBreakdown = useMemo(() => {
    const map = {};
    tasks.filter((t) => !t.archived).forEach((t) => { map[t.category || 'General'] = (map[t.category || 'General'] || 0) + 1; });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [tasks]);

  const priorityBreakdown = useMemo(() => {
    const map = { high: 0, medium: 0, low: 0 };
    tasks.filter((t) => !t.archived).forEach((t) => { map[t.priority || 'medium'] += 1; });
    return Object.entries(map).map(([name, value]) => ({ name, value }));
  }, [tasks]);

  const completionRate = useMemo(() => {
    const active = tasks.filter((t) => !t.archived);
    const done = active.filter((t) => t.completed).length;
    const pct = active.length ? Math.round((done / active.length) * 100) : 0;
    return [{ name: 'Done', value: pct }, { name: 'Remaining', value: 100 - pct }];
  }, [tasks]);

  const timeAnalysis = useMemo(() => {
    const withBoth = tasks.filter((t) => t.completed && t.estimatedMinutes && t.actualMinutes);
    const avgEst = withBoth.length ? Math.round(withBoth.reduce((s, t) => s + t.estimatedMinutes, 0) / withBoth.length) : 0;
    const avgAct = withBoth.length ? Math.round(withBoth.reduce((s, t) => s + t.actualMinutes, 0) / withBoth.length) : 0;
    return { avgEst, avgAct, sampled: withBoth.length };
  }, [tasks]);

  return (
    <div className="p-8 max-w-6xl mx-auto space-y-5">
      <h1 className="text-2xl font-display font-bold">Productivity Analytics</h1>

      <div className="grid grid-cols-3 gap-4">
        <MiniStat icon={Flame} label="Current Streak" value={`${gamification.streak}d`} color="text-warning" />
        <MiniStat icon={Target} label="Total Completed" value={gamification.totalCompleted} color="text-success" />
        <MiniStat icon={Timer} label="Avg. Est vs Actual" value={timeAnalysis.sampled ? `${timeAnalysis.avgEst}m / ${timeAnalysis.avgAct}m` : '—'} color="text-accent-400" />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <ChartCard title="Daily Productivity (14 days)">
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={dailyCompletion}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#8a8aa3' }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#8a8aa3' }} axisLine={false} tickLine={false} width={24} />
              <Tooltip contentStyle={tooltipStyle} itemStyle={tooltipItemStyle} labelStyle={tooltipLabelStyle} />
              <Line type="monotone" dataKey="completed" stroke="#7c5cff" strokeWidth={2.5} dot={{ r: 2 }} activeDot={{ r: 5 }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Weekly Productivity">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={weeklyBar}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis dataKey="week" tick={{ fontSize: 10, fill: '#8a8aa3' }} axisLine={false} tickLine={false} />
              <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#8a8aa3' }} axisLine={false} tickLine={false} width={24} />
              <Tooltip contentStyle={tooltipStyle} itemStyle={tooltipItemStyle} labelStyle={tooltipLabelStyle} />
              <Bar dataKey="completed" fill="#3ddc97" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Completion Rate">
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={completionRate} dataKey="value" innerRadius={55} outerRadius={80} paddingAngle={3}>
                <Cell fill="#7c5cff" />
                <Cell fill="rgba(255,255,255,0.08)" />
              </Pie>
              <Tooltip contentStyle={tooltipStyle} itemStyle={tooltipItemStyle} labelStyle={tooltipLabelStyle} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Priority Distribution">
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={priorityBreakdown} dataKey="value" nameKey="name" innerRadius={45} outerRadius={80} paddingAngle={3}>
                {priorityBreakdown.map((_, i) => <Cell key={i} fill={['#ff5c7c', '#f4b740', '#3ddc97'][i]} />)}
              </Pie>
              <Legend wrapperStyle={{ fontSize: 11, color: '#e9e9f2' }} />
              <Tooltip contentStyle={tooltipStyle} itemStyle={tooltipItemStyle} labelStyle={tooltipLabelStyle} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard title="Tasks by Category" full>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={categoryBreakdown} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
              <XAxis type="number" allowDecimals={false} tick={{ fontSize: 10, fill: '#8a8aa3' }} axisLine={false} tickLine={false} />
              <YAxis dataKey="name" type="category" tick={{ fontSize: 11, fill: '#8a8aa3' }} axisLine={false} tickLine={false} width={80} />
              <Tooltip contentStyle={tooltipStyle} itemStyle={tooltipItemStyle} labelStyle={tooltipLabelStyle} />
              <Bar dataKey="value" radius={[0, 6, 6, 0]}>
                {categoryBreakdown.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </div>
  );
}

// Recharts' <Tooltip> defaults its label/item text to a dark, near-black
// color meant for light backgrounds. contentStyle alone only styles the
// tooltip's outer box — without itemStyle/labelStyle too, the text itself
// stayed dark-on-dark and was effectively invisible on hover.
const tooltipStyle = { background: '#16161f', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, fontSize: 12 };
const tooltipItemStyle = { color: '#e9e9f2' };
const tooltipLabelStyle = { color: '#ffffff', fontWeight: 600, marginBottom: 4 };

function ChartCard({ title, children, full }) {
  return (
    <TiltCard max={2} scale={1.005} className={`card-surface rounded-xl2 p-5 ${full ? 'col-span-2' : ''}`}>
      <h3 className="text-sm font-display font-semibold mb-2 text-white/70">{title}</h3>
      {children}
    </TiltCard>
  );
}

function MiniStat({ icon: Icon, label, value, color }) {
  return (
    <TiltCard max={8} className="card-surface rounded-xl2 p-4 flex items-center gap-3">
      <div className={`w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center ${color}`}><Icon size={18} /></div>
      <div>
        <div className="text-lg font-display font-bold">{value}</div>
        <div className="text-[11px] text-white/40">{label}</div>
      </div>
    </TiltCard>
  );
}
