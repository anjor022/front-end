import { Activity, Battery, Radiation, Radio, Thermometer, Wind } from 'lucide-react';
import type { Telemetry } from '@/types/mission';
import type { Severity } from '@/types/mission';
import { Bar, Panel } from '@/components/ui/Primitives';

interface TelemetryProps {
  telemetry: Telemetry;
}

interface MetricConfig {
  key: keyof Telemetry;
  label: string;
  unit: string;
  icon: typeof Activity;
  warn: number;
  crit: number;
  invert: boolean; // lower is worse
  max: number;
  decimals: number;
}

const metrics: MetricConfig[] = [
  { key: 'oxygen', label: 'Oxygen', unit: '%', icon: Wind, warn: 60, crit: 30, invert: true, max: 100, decimals: 1 },
  { key: 'pressure', label: 'Pressure', unit: 'kPa', icon: Activity, warn: 85, crit: 70, invert: true, max: 110, decimals: 1 },
  { key: 'battery', label: 'Battery', unit: '%', icon: Battery, warn: 40, crit: 15, invert: true, max: 100, decimals: 1 },
  { key: 'temperature', label: 'Cabin Temp', unit: '°C', icon: Thermometer, warn: 28, crit: 35, invert: false, max: 45, decimals: 1 },
  { key: 'comm', label: 'Comms', unit: '%', icon: Radio, warn: 70, crit: 40, invert: true, max: 100, decimals: 1 },
  { key: 'radiation', label: 'Radiation', unit: 'mSv/h', icon: Radiation, warn: 0.4, crit: 1.0, invert: false, max: 2, decimals: 3 },
];

function severityFor(value: number, cfg: MetricConfig): Severity {
  if (cfg.invert) {
    if (value <= cfg.crit) return 'CRITICAL';
    if (value <= cfg.warn) return 'WARNING';
  } else {
    if (value >= cfg.crit) return 'CRITICAL';
    if (value >= cfg.warn) return 'WARNING';
  }
  return 'NOMINAL';
}

function MetricRow({ cfg, telemetry }: { cfg: MetricConfig; telemetry: Telemetry }) {
  const value = telemetry[cfg.key] as number;
  const sev = severityFor(value, cfg);
  const Icon = cfg.icon;
  const colorClass = sev === 'NOMINAL' ? 'text-nominal' : sev === 'WARNING' ? 'text-warning' : 'text-critical';

  return (
    <div className="px-3 py-2 border-b border-ice-400/8 last:border-b-0">
      <div className="flex items-center justify-between mb-1">
        <div className="flex items-center gap-2">
          <Icon className={`w-3.5 h-3.5 ${colorClass}`} />
          <span className="text-2xs tracking-wider uppercase text-ice-300/70">{cfg.label}</span>
        </div>
        <span className={`tlm-value text-sm font-semibold ${colorClass}`}>
          {value.toFixed(cfg.decimals)}
          <span className="text-2xs ml-1 opacity-60">{cfg.unit}</span>
        </span>
      </div>
      <Bar value={value} max={cfg.max} severity={sev} />
    </div>
  );
}

export default function TelemetryPanel({ telemetry }: TelemetryProps) {
  return (
    <Panel title="Telemetry · Live" className="h-full">
      <div className="overflow-y-auto h-full">
        {metrics.map((m) => (
          <MetricRow key={m.key} cfg={m} telemetry={telemetry} />
        ))}
        {/* Solar illumination indicator */}
        <div className="px-3 py-2 flex items-center justify-between">
          <span className="text-2xs tracking-wider uppercase text-ice-300/70">Solar Illumination</span>
          <span className={`tlm-value text-2xs font-mono ${telemetry.solar_illuminated ? 'text-nominal' : 'text-critical'}`}>
            {telemetry.solar_illuminated ? 'ILLUMINATED' : 'ECLIPSE'}
          </span>
        </div>
      </div>
    </Panel>
  );
}
