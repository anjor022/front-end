import { Pause, Play, RotateCcw, SkipForward, Zap } from 'lucide-react';
import type { ConnectionStatus, MissionState, Severity } from '@/types/mission';
import { SeverityBadge, StatusDot } from '@/components/ui/Primitives';

function formatElapsed(s: number): string {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = Math.floor(s % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

const connConfig: Record<ConnectionStatus, { color: string; label: string; pulse: boolean }> = {
  LIVE: { color: 'text-nominal', label: 'LIVE', pulse: false },
  CONNECTING: { color: 'text-warning', label: 'CONNECTING', pulse: true },
  OFFLINE: { color: 'text-critical', label: 'OFFLINE', pulse: true },
};

const healthLabel: Record<Severity, string> = {
  NOMINAL: 'NOMINAL',
  WARNING: 'WARNING',
  CRITICAL: 'CRITICAL',
};

interface HeaderProps {
  state: MissionState;
  connection: ConnectionStatus;
  onControl: (cmd: 'play' | 'pause' | 'step' | 'reset') => void;
}

export default function CommandHeader({ state, connection, onControl }: HeaderProps) {
  const conn = connConfig[connection];
  const isRunning = state.running;

  return (
    <header className="panel border-b border-ice-400/20 px-4 py-2 flex items-center justify-between gap-4 flex-shrink-0">
      {/* Left: mission identity */}
      <div className="flex items-center gap-4 min-w-0">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 border border-ice-400/40 flex items-center justify-center bg-ice-900/30">
            <Zap className="w-4 h-4 text-ice-300" />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-bold tracking-[0.2em] text-ice-100 glow-ice">MARS MISSION CONTROL</div>
            <div className="text-2xs text-ice-400/60 tracking-wider uppercase">Digital Twin · Ares VII</div>
          </div>
        </div>

        <div className="h-8 w-px bg-ice-400/15" />

        {/* Phase */}
        <div className="leading-tight">
          <div className="text-2xs text-ice-400/50 tracking-wider uppercase">Phase</div>
          <div className="text-sm font-mono font-semibold text-ice-200">{state.phase}</div>
        </div>

        {/* Elapsed */}
        <div className="leading-tight">
          <div className="text-2xs text-ice-400/50 tracking-wider uppercase">MET</div>
          <div className="text-sm font-mono font-semibold text-ice-100 tlm-value">{formatElapsed(state.elapsed)}</div>
        </div>
      </div>

      {/* Center: connection + health */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 px-2.5 py-1 border border-ice-400/20 bg-void-800/60">
          <StatusDot severity={connection === 'LIVE' ? 'NOMINAL' : connection === 'CONNECTING' ? 'WARNING' : 'CRITICAL'} pulse={connection !== 'LIVE'} />
          <span className={`text-2xs font-mono font-bold tracking-wider ${conn.color}`}>{conn.label}</span>
        </div>

        <SeverityBadge severity={state.health} label={`HEALTH: ${healthLabel[state.health]}`} />
      </div>

      {/* Right: controls */}
      <div className="flex items-center gap-1.5">
        <button
          onClick={() => onControl('play')}
          disabled={isRunning}
          className="flex items-center gap-1.5 px-3 py-1.5 text-2xs font-semibold tracking-wider uppercase border border-nominal/40 bg-nominal/10 text-nominal hover:bg-nominal/20 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          <Play className="w-3.5 h-3.5" />
          Play
        </button>
        <button
          onClick={() => onControl('pause')}
          disabled={!isRunning}
          className="flex items-center gap-1.5 px-3 py-1.5 text-2xs font-semibold tracking-wider uppercase border border-warning/40 bg-warning/10 text-warning hover:bg-warning/20 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
        >
          <Pause className="w-3.5 h-3.5" />
          Pause
        </button>
        <button
          onClick={() => onControl('step')}
          className="flex items-center gap-1.5 px-3 py-1.5 text-2xs font-semibold tracking-wider uppercase border border-ice-400/30 bg-ice-900/20 text-ice-200 hover:bg-ice-800/30 transition-colors"
        >
          <SkipForward className="w-3.5 h-3.5" />
          Step
        </button>
        <button
          onClick={() => onControl('reset')}
          className="flex items-center gap-1.5 px-3 py-1.5 text-2xs font-semibold tracking-wider uppercase border border-critical/30 bg-critical/5 text-critical/90 hover:bg-critical/15 transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Reset
        </button>
      </div>
    </header>
  );
}
