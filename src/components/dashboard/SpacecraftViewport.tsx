import { useState } from 'react';
import { Crosshair, Maximize2, MousePointerClick } from 'lucide-react';
import Spacecraft, { type ModuleInfo } from '@/components/spacecraft/Spacecraft';
import type { Emergencies, Telemetry } from '@/types/mission';

interface ViewportProps {
  telemetry: Telemetry;
  emergencies: Emergencies;
}

const moduleDescriptions: Record<string, { name: string; system: string; desc: string }> = {
  capsule: { name: 'Crew Capsule', system: 'Life Support', desc: 'Pressurized crew compartment. Houses 4 astronauts with ECLSS, seating, and flight consoles.' },
  service: { name: 'Service Module', system: 'Power & Life Support', desc: 'Primary bus carrying power distribution, thermal radiators, and consumable storage.' },
  solar: { name: 'Solar Arrays', system: 'Power', desc: 'Deployable photovoltaic panels providing primary electrical power during illuminated phases.' },
  comm: { name: 'Communication Array', system: 'Communications', desc: 'High-gain dish and omnidirectional whip antennas for deep-space link to ground stations.' },
  propulsion: { name: 'Propulsion Module', system: 'Propulsion', desc: 'Gold thermal-wrapped section housing propellant tanks and main engine feed systems.' },
  engine: { name: 'Engine Cluster', system: 'Propulsion', desc: 'Five-nozzle thruster cluster providing primary delta-v for trajectory maneuvers.' },
};

export default function SpacecraftViewport({ telemetry, emergencies }: ViewportProps) {
  const [selected, setSelected] = useState<ModuleInfo | null>(null);

  return (
    <div className="canvas-wrap bg-grid-fine relative w-full h-full overflow-hidden">
      {/* Top-left overlay */}
      <div className="absolute top-3 left-3 z-10 flex items-center gap-2 pointer-events-none">
        <div className="flex items-center gap-1.5 px-2 py-1 border border-ice-400/20 bg-void-900/70 backdrop-blur-sm">
          <Crosshair className="w-3 h-3 text-ice-300" />
          <span className="text-2xs font-mono tracking-wider uppercase text-ice-200">Spacecraft View</span>
        </div>
      </div>

      {/* Top-right overlay */}
      <div className="absolute top-3 right-3 z-10 flex items-center gap-2 pointer-events-none">
        <div className="flex items-center gap-1.5 px-2 py-1 border border-ice-400/20 bg-void-900/70 backdrop-blur-sm">
          <MousePointerClick className="w-3 h-3 text-ice-400/60" />
          <span className="text-2xs font-mono text-ice-400/60">CLICK MODULES · DRAG TO ORBIT</span>
        </div>
      </div>

      {/* Emergency banner */}
      {(emergencies.oxygen_leak || emergencies.power_failure) && (
        <div className="absolute top-14 left-1/2 -translate-x-1/2 z-10 pointer-events-none">
          <div className={`px-4 py-1.5 border ${emergencies.oxygen_leak ? 'border-critical/50 bg-critical/15' : 'border-warning/50 bg-warning/15'} backdrop-blur-sm`}>
            <span className={`text-xs font-bold tracking-[0.2em] uppercase ${emergencies.oxygen_leak ? 'text-critical' : 'text-warning'} animate-pulse-slow`}>
              {emergencies.oxygen_leak ? '⚠ OXYGEN LEAK DETECTED' : '⚠ POWER FAILURE'}
            </span>
          </div>
        </div>
      )}

      {/* The 3D canvas */}
      <Spacecraft telemetry={telemetry} emergencies={emergencies} onSelect={setSelected} selectedId={selected?.id ?? null} />

      {/* Bottom module info */}
      {selected && moduleDescriptions[selected.id] && (
        <div className="absolute bottom-3 left-3 right-3 z-10 pointer-events-none">
          <div className="panel corner-ticks px-3 py-2 max-w-md">
            <div className="flex items-center gap-2 mb-1">
              <Maximize2 className="w-3 h-3 text-ice-300" />
              <span className="text-2xs font-semibold tracking-wider uppercase text-ice-100">{moduleDescriptions[selected.id].name}</span>
              <span className="text-2xs font-mono text-ice-400/50 ml-auto">{moduleDescriptions[selected.id].system}</span>
            </div>
            <p className="text-2xs text-ice-300/60 leading-relaxed">{moduleDescriptions[selected.id].desc}</p>
          </div>
        </div>
      )}
    </div>
  );
}
