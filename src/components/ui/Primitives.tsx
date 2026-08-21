import type { ReactNode } from 'react';
import type { Severity } from '@/types/mission';

const severityClasses: Record<Severity, { dot: string; text: string; border: string; bg: string; glow: string }> = {
  NOMINAL: {
    dot: 'bg-nominal',
    text: 'text-nominal',
    border: 'border-nominal/40',
    bg: 'bg-nominal/10',
    glow: 'glow-nominal',
  },
  WARNING: {
    dot: 'bg-warning',
    text: 'text-warning',
    border: 'border-warning/40',
    bg: 'bg-warning/10',
    glow: 'glow-warning',
  },
  CRITICAL: {
    dot: 'bg-critical',
    text: 'text-critical',
    border: 'border-critical/50',
    bg: 'bg-critical/10',
    glow: 'glow-critical',
  },
};

export function severityClassesFor(sev: Severity) {
  return severityClasses[sev];
}

export function StatusDot({ severity, pulse = false }: { severity: Severity; pulse?: boolean }) {
  const c = severityClasses[severity];
  return (
    <span
      className={`status-dot ${c.dot} ${pulse ? 'animate-pulse-slow' : ''}`}
      style={{ boxShadow: `0 0 6px ${severity === 'NOMINAL' ? 'rgba(62,224,143,0.6)' : severity === 'WARNING' ? 'rgba(255,181,71,0.6)' : 'rgba(255,77,94,0.7)'}` }}
    />
  );
}

export function SeverityBadge({ severity, label }: { severity: Severity; label?: string }) {
  const c = severityClasses[severity];
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-2xs font-semibold tracking-wider uppercase border ${c.border} ${c.bg} ${c.text}`}>
      <StatusDot severity={severity} pulse={severity !== 'NOMINAL'} />
      {label ?? severity}
    </span>
  );
}

export function Panel({
  title,
  children,
  className = '',
  right,
}: {
  title: string;
  children: ReactNode;
  className?: string;
  right?: ReactNode;
}) {
  return (
    <div className={`panel corner-ticks flex flex-col ${className}`}>
      <div className="panel-header flex items-center justify-between px-3 py-1.5">
        <h2 className="text-2xs font-semibold tracking-[0.15em] uppercase text-ice-300/80">{title}</h2>
        {right}
      </div>
      <div className="flex-1 min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}

export function Bar({ value, max = 100, severity }: { value: number; max?: number; severity: Severity }) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const color =
    severity === 'NOMINAL' ? 'bg-nominal' : severity === 'WARNING' ? 'bg-warning' : 'bg-critical';
  const glow =
    severity === 'NOMINAL' ? 'shadow-glow-nominal' : severity === 'WARNING' ? 'shadow-glow-warning' : 'shadow-glow-critical';
  return (
    <div className="h-1.5 w-full bg-void-700/80 overflow-hidden">
      <div className={`bar-fill h-full ${color} ${glow}`} style={{ width: `${pct}%` }} />
    </div>
  );
}
