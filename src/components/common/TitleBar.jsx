import { Minus, Square, X, Zap } from 'lucide-react';
import { bridge } from '@/store/useStore';

export default function TitleBar() {
  return (
    <div className="draggable-titlebar h-9 flex items-center justify-between pl-3 pr-0 select-none bg-black/70 border-b border-white/5 relative z-[2]">
      <div className="flex items-center gap-2 text-xs font-display font-semibold tracking-wide text-white/70">
        <Zap size={14} className="text-accent-400" />
        TaskFlow
      </div>
      <div className="no-drag flex h-full">
        <button
          onClick={() => bridge.window.minimize()}
          className="w-11 h-full flex items-center justify-center hover:bg-white/10 transition-colors text-white/60"
        >
          <Minus size={14} />
        </button>
        <button
          onClick={() => bridge.window.maximize()}
          className="w-11 h-full flex items-center justify-center hover:bg-white/10 transition-colors text-white/60"
        >
          <Square size={11} />
        </button>
        <button
          onClick={() => bridge.window.close()}
          className="w-11 h-full flex items-center justify-center hover:bg-danger transition-colors text-white/60 hover:text-white"
        >
          <X size={15} />
        </button>
      </div>
    </div>
  );
}
