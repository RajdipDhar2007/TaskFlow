import { useRef, useState } from 'react';
import { Download, Upload, User } from 'lucide-react';
import { useStore, bridge } from '@/store/useStore';

const ACCENTS = ['#7c5cff', '#3ddc97', '#f4c95d', '#ff5c7c', '#38bdf8', '#f472b6'];

export default function Settings() {
  const settings = useStore((s) => s.settings);
  const updateSettings = useStore((s) => s.updateSettings);
  const fileInputRef = useRef(null);

  const set = (patch) => updateSettings(patch);
  const [nameDraft, setNameDraft] = useState(settings.userName || '');
  const saveName = () => {
    const trimmed = nameDraft.trim();
    if (trimmed) set({ userName: trimmed });
  };

  const handleExportJSON = async () => {
    const json = await bridge.data.exportJSON();
    downloadFile(json, 'taskflow-backup.json', 'application/json');
  };

  const handleExportCSV = async () => {
    const csv = await bridge.data.exportCSV();
    downloadFile(csv, 'taskflow-tasks.csv', 'text/csv');
  };

  const handleImport = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = await bridge.data.importJSON(text);
    if (res.success) window.location.reload();
    e.target.value = '';
  };

  return (
    <div className="p-8 max-w-3xl mx-auto space-y-6">
      <h1 className="text-2xl font-display font-bold">Settings</h1>

      <Section title="Profile">
        <Row label="Your Name">
          <div className="flex gap-2">
            <input
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              onBlur={saveName}
              onKeyDown={(e) => e.key === 'Enter' && saveName()}
              placeholder="Add your name"
              className="input-select w-44"
            />
            <div className="w-9 h-9 rounded-full bg-accent-500/15 flex items-center justify-center text-accent-300 shrink-0">
              <User size={16} />
            </div>
          </div>
        </Row>
      </Section>

      <Section title="Appearance">
        <Row label="Accent Color">
          <div className="flex items-center gap-2">
            {ACCENTS.map((c) => (
              <button
                key={c}
                onClick={() => set({ accentColor: c })}
                className="w-7 h-7 rounded-full ring-2 transition-all hover:scale-110"
                style={{ background: c, borderColor: c, ...(settings.accentColor === c ? { boxShadow: `0 0 0 2px #000000, 0 0 0 4px ${c}` } : {}) }}
              />
            ))}
            <label className="w-7 h-7 rounded-full overflow-hidden relative cursor-pointer ring-1 ring-white/15 hover:scale-110 transition-all" title="Custom color">
              <input
                type="color"
                value={settings.accentColor || '#7c5cff'}
                onChange={(e) => set({ accentColor: e.target.value })}
                className="absolute -top-1 -left-1 w-9 h-9 cursor-pointer border-none p-0 bg-transparent"
              />
            </label>
          </div>
        </Row>
        <Row label="Animation Intensity">
          <Select value={settings.animationIntensity} onChange={(v) => set({ animationIntensity: v })} options={['full', 'reduced', 'minimal']} />
        </Row>
        <Row label="Reduced Motion">
          <Switch checked={settings.reducedMotion} onChange={(v) => set({ reducedMotion: v })} />
        </Row>
      </Section>

      <Section title="Sound & Effects">
        <Row label="Sound Effects"><Switch checked={settings.soundEffects} onChange={(v) => set({ soundEffects: v })} /></Row>
        <Row label="Confetti on Completion"><Switch checked={settings.confetti} onChange={(v) => set({ confetti: v })} /></Row>
        <Row label="Gamification (XP, Levels, Achievements)"><Switch checked={settings.gamification} onChange={(v) => set({ gamification: v })} /></Row>
      </Section>

      <Section title="Tasks & Reminders">
        <Row label="Default Priority">
          <Select value={settings.defaultPriority} onChange={(v) => set({ defaultPriority: v })} options={['low', 'medium', 'high']} />
        </Row>
        <Row label="Default Reminder (minutes before)">
          <input type="number" min="0" value={settings.defaultReminderMinutesBefore ?? ''} onChange={(e) => set({ defaultReminderMinutesBefore: Number(e.target.value) })} className="input-select w-24" />
        </Row>
        <Row label="First Day of Week">
          <Select value={settings.firstDayOfWeek} onChange={(v) => set({ firstDayOfWeek: v })} options={['monday', 'sunday']} />
        </Row>
        <Row label="Time Format">
          <Select value={settings.timeFormat} onChange={(v) => set({ timeFormat: v })} options={['24h', '12h']} />
        </Row>
      </Section>

      <Section title="Focus Mode">
        <Row label="Work Duration (min)">
          <input type="number" value={settings.pomodoro?.work ?? 25} onChange={(e) => set({ pomodoro: { ...settings.pomodoro, work: Number(e.target.value) } })} className="input-select w-24" />
        </Row>
        <Row label="Short Break (min)">
          <input type="number" value={settings.pomodoro?.shortBreak ?? 5} onChange={(e) => set({ pomodoro: { ...settings.pomodoro, shortBreak: Number(e.target.value) } })} className="input-select w-24" />
        </Row>
        <Row label="Long Break (min)">
          <input type="number" value={settings.pomodoro?.longBreak ?? 15} onChange={(e) => set({ pomodoro: { ...settings.pomodoro, longBreak: Number(e.target.value) } })} className="input-select w-24" />
        </Row>
      </Section>

      <Section title="Windows Integration">
        <Row label="Start with Windows"><Switch checked={settings.startWithWindows} onChange={(v) => set({ startWithWindows: v })} /></Row>
        <Row label="Minimize to Tray"><Switch checked={settings.minimizeToTray} onChange={(v) => set({ minimizeToTray: v })} /></Row>
        <Row label="Launch Minimized"><Switch checked={settings.launchMinimized} onChange={(v) => set({ launchMinimized: v })} /></Row>
      </Section>

      <Section title="Data">
        <div className="flex gap-3 flex-wrap">
          <button onClick={handleExportJSON} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-sm"><Download size={14} /> Export JSON</button>
          <button onClick={handleExportCSV} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-sm"><Download size={14} /> Export CSV</button>
          <button onClick={() => fileInputRef.current?.click()} className="flex items-center gap-2 px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-sm"><Upload size={14} /> Import Backup</button>
          <input ref={fileInputRef} type="file" accept=".json" className="hidden" onChange={handleImport} />
        </div>
        <p className="text-[11px] text-white/30 mt-2">All data is stored locally on your device. TaskFlow works fully offline and never sends your tasks anywhere.</p>
      </Section>
    </div>
  );
}

function downloadFile(content, filename, mime) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

function Section({ title, children }) {
  return (
    <div className="card-surface rounded-xl2 p-5 space-y-4">
      <h3 className="text-sm font-display font-semibold text-white/70">{title}</h3>
      {children}
    </div>
  );
}

function Row({ label, children }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-white/60">{label}</span>
      {children}
    </div>
  );
}

function Switch({ checked, onChange }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className={`w-10 h-6 rounded-full transition-colors relative ${checked ? 'bg-accent-500' : 'bg-white/10'}`}
    >
      <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-white transition-transform ${checked ? 'translate-x-4.5 left-0.5' : 'left-0.5'}`} style={{ transform: checked ? 'translateX(16px)' : 'translateX(0)' }} />
    </button>
  );
}

function Select({ value, onChange, options }) {
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className="input-select w-36 capitalize">
      {options.map((o) => <option key={o} value={o} className="bg-base-800 capitalize">{o}</option>)}
    </select>
  );
}


