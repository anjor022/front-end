import { Clock } from 'lucide-react';
import type { TimelineEvent } from '@/types/mission';
import { Panel, StatusDot } from '@/components/ui/Primitives';

interface TimelineProps {
  events: TimelineEvent[];
}

function formatT(t: number): string {
  const m = Math.floor(t / 60);
  const s = Math.floor(t % 60);
  return `T+${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function MissionTimeline({ events }: TimelineProps) {
  const reversed = [...events].reverse();
  return (
    <Panel title="Mission Timeline" className="h-full" right={<span className="text-2xs font-mono text-ice-400/50">{events.length} EVENTS</span>}>
      <div className="overflow-y-auto h-full">
        {reversed.map((e, i) => (
          <div key={i} className="px-3 py-1.5 border-b border-ice-400/8 last:border-b-0 flex items-start gap-2.5">
            <div className="flex flex-col items-center pt-0.5">
              <StatusDot severity={e.severity} pulse={e.severity !== 'NOMINAL'} />
              {i < reversed.length - 1 && <div className="w-px h-4 bg-ice-400/10 mt-1" />}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-2xs font-mono text-ice-400/50 tlm-value">{formatT(e.t)}</span>
                <span className={`text-2xs ${e.severity === 'CRITICAL' ? 'text-critical' : e.severity === 'WARNING' ? 'text-warning' : 'text-ice-200/80'} truncate`}>
                  {e.label}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </Panel>
  );
}
