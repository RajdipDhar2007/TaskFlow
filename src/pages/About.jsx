import { useEffect, useState } from 'react';
import { Zap, ShieldCheck, Github, Linkedin, Mail } from 'lucide-react';
import { bridge } from '@/store/useStore';
import TiltCard from '@/components/common/TiltCard';

export default function About() {
  const [version, setVersion] = useState('1.0.0');
  useEffect(() => { bridge.app.getVersion().then(setVersion); }, []);

  return (
    <div className="p-8 max-w-2xl mx-auto space-y-6">
      <div className="text-center py-6">
        <div className="w-16 h-16 mx-auto rounded-2xl bg-gradient-to-br from-accent-500 to-accent-700 flex items-center justify-center shadow-glow mb-4 animate-floaty">
          <Zap size={28} />
        </div>
        <h1 className="text-2xl font-display font-bold">TaskFlow</h1>
        <p className="text-white/40 text-sm mt-1">Version {version}</p>
        <p className="text-white/60 text-sm mt-4 max-w-md mx-auto leading-relaxed">
          A premium productivity command center — tasks, habits, focus sessions, calendar, kanban and analytics, designed to feel fast and satisfying.
        </p>
      </div>

      <TiltCard max={5} className="card-surface rounded-xl2 p-5 text-center">
        <div className="text-[10px] uppercase tracking-[0.2em] text-white/30 mb-1">Developer</div>
        <div className="gold-text text-xl">RAJDIP DHAR</div>
      </TiltCard>

      <div className="grid grid-cols-2 gap-4">
        <TiltCard max={5} className="card-surface rounded-xl2 p-4">
          <h3 className="text-sm font-semibold text-white/70 mb-2">Technology</h3>
          <ul className="text-xs text-white/50 space-y-1">
            <li>Electron + React + Vite</li>
            <li>Tailwind CSS + Framer Motion</li>
            <li>Recharts</li>
            <li>Local JSON file storage</li>
          </ul>
        </TiltCard>
        <TiltCard max={5} className="card-surface rounded-xl2 p-4">
          <h3 className="text-sm font-semibold text-white/70 mb-2 flex items-center gap-1.5"><ShieldCheck size={14} className="text-success" /> Privacy</h3>
          <p className="text-xs text-white/50 leading-relaxed">
            100% offline and local-first. No telemetry, no analytics, no external servers. Your tasks never leave your device.
          </p>
        </TiltCard>
      </div>

      <TiltCard max={4} className="card-surface rounded-xl2 p-4 space-y-3">
        <a
          href="https://github.com/RajdipDhar"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between text-xs text-white/50 hover:text-white/80 transition-colors"
        >
          <span className="flex items-center gap-2"><Github size={14} /> GitHub</span>
          <span className="text-white/30">github.com/RajdipDhar</span>
        </a>
        <a
          href="https://www.linkedin.com/in/rajdip-dhar-a5ba98428/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between text-xs text-white/50 hover:text-white/80 transition-colors"
        >
          <span className="flex items-center gap-2"><Linkedin size={14} /> LinkedIn</span>
          <span className="text-white/30">rajdip-dhar-a5ba98428</span>
        </a>
        <a
          href="mailto:rajdipdharofficial@gmail.com"
          className="flex items-center justify-between text-xs text-white/50 hover:text-white/80 transition-colors"
        >
          <span className="flex items-center gap-2"><Mail size={14} /> Email</span>
          <span className="text-white/30">rajdipdharofficial@gmail.com</span>
        </a>
      </TiltCard>

      <div className="text-center text-[11px] text-white/25">MIT Licensed · Copyright © 2026 Rajdip Dhar</div>
    </div>
  );
}
