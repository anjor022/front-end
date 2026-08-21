import { AlertTriangle, CheckCircle, Power, Wind } from 'lucide-react';
import type { Emergencies } from '@/types/mission';
import { Panel } from '@/components/ui/Primitives';

interface EmergencyOpsProps {
  emergencies: Emergencies;
  onTrigger: (etype: 'OXYGEN_LEAK' | 'POWER_FAILURE') => void;
  onResolve: (etype: 'OXYGEN_LEAK' | 'POWER_FAILURE') => void;
}

function EmergencyCard({
  icon: Icon,
  title,
  system,
  active,
  onTrigger,
  onResolve,
  activeColor,
}: {
  icon: typeof Wind;
  title: string;
  system: string;
  active: boolean;
  onTrigger: () => void;
  onResolve: () => void;
  activeColor: 'critical' | 'warning';
}) {
  const color = activeColor === 'critical' ? 'critical' : 'warning';
  const borderClass = active ? `border-${color}/60` : 'border-ice-400/15';
  const bgClass = active ? `bg-${color}/10` : 'bg-void-800/40';

  return (
    <div className={`border ${borderClass} ${bgClass} px-3 py-2.5 transition-colors`}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <Icon className={`w-4 h-4 ${active ? `text-${color}` : 'text-ice-300/60'}`} />
          <div className="leading-tight">
            <div className="text-xs font-semibold tracking-wider uppercase text-ice-100">{title}</div>
            <div className="text-2xs text-ice-400/50 tracking-wide">{system}</div>
          </div>
        </div>
        {active ? (
          <span className={`flex items-center gap-1 text-2xs font-bold tracking-wider uppercase text-${color} animate-pulse-slow`}>
            <AlertTriangle className="w-3 h-3" />
            ACTIVE
          </span>
        ) : (
          <span className="flex items-center gap-1 text-2xs font-mono text-nominal/70">
            <CheckCircle className="w-3 h-3" />
            STANDBY
          </span>
        )}
      </div>
      <div className="flex gap-1.5">
        <button
          onClick={onTrigger}
          disabled={active}
          className={`flex-1 px-2 py-1.5 text-2xs font-semibold tracking-wider uppercase border transition-colors ${
            active
              ? 'border-ice-400/10 text-ice-400/30 cursor-not-allowed'
              : `border-${color}/40 bg-${color}/5 text-${color} hover:bg-${color}/20`
          }`}
        >
          Trigger
        </button>
        <button
          onClick={onResolve}
          disabled={!active}
          className={`flex-1 px-2 py-1.5 text-2xs font-semibold tracking-wider uppercase border transition-colors ${
            !active
              ? 'border-ice-400/10 text-ice-400/30 cursor-not-allowed'
              : 'border-nominal/40 bg-nominal/10 text-nominal hover:bg-nominal/20'
          }`}
        >
          Resolve
        </button>
      </div>
    </div>
  );
}

export default function EmergencyOps({ emergencies, onTrigger, onResolve }: EmergencyOpsProps) {
  return (
    <Panel title="Emergency Operations" className="h-full" right={<span className="text-2xs text-critical/70 font-mono tracking-wider">AUTHORIZED</span>}>
      <div className="p-2.5 space-y-2 overflow-y-auto h-full">
        <EmergencyCard
          icon={Wind}
          title="Oxygen Leak"
          system="Life Support System"
          active={emergencies.oxygen_leak}
          onTrigger={() => onTrigger('OXYGEN_LEAK')}
          onResolve={() => onResolve('OXYGEN_LEAK')}
          activeColor="critical"
        />
        <EmergencyCard
          icon={Power}
          title="Power Failure"
          system="Solar / Power Bus"
          active={emergencies.power_failure}
          onTrigger={() => onTrigger('POWER_FAILURE')}
          onResolve={() => onResolve('POWER_FAILURE')}
          activeColor="warning"
        />
        <div className="px-2 py-1.5 border border-ice-400/10 bg-void-900/40">
          <p className="text-2xs text-ice-400/40 leading-relaxed">
            Emergency commands are sent directly to the mission simulation backend. Telemetry will reflect the physical impact in real time.
          </p>
        </div>
      </div>
    </Panel>
  );
}
