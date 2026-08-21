import { Heart, Users } from 'lucide-react';
import type { CrewMember } from '@/types/mission';
import { Panel, StatusDot } from '@/components/ui/Primitives';

interface CrewProps {
  crew: CrewMember[];
}

export default function CrewPanel({ crew }: CrewProps) {
  return (
    <Panel title="Crew Monitoring" className="h-full" right={<span className="text-2xs font-mono text-ice-400/50">{crew.length} ABOARD</span>}>
      <div className="overflow-y-auto h-full">
        {crew.map((c) => (
          <div key={c.id} className="px-3 py-2 border-b border-ice-400/8 last:border-b-0 flex items-center gap-2.5">
            <div className="w-7 h-7 border border-ice-400/20 bg-void-700/60 flex items-center justify-center flex-shrink-0">
              <Users className="w-3.5 h-3.5 text-ice-300/60" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-xs font-semibold text-ice-100 truncate">{c.name}</div>
              <div className="text-2xs text-ice-400/50 tracking-wide">{c.role}</div>
            </div>
            <div className="flex items-center gap-1.5 flex-shrink-0">
              <Heart className={`w-3 h-3 ${c.vitals_ok ? 'text-nominal' : 'text-critical'}`} />
              <span className={`text-2xs font-mono ${c.vitals_ok ? 'text-nominal/70' : 'text-critical'}`}>{c.status}</span>
            </div>
          </div>
        ))}
      </div>
    </Panel>
  );
}
