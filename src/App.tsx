import { AlertCircle, Loader2 } from 'lucide-react';
import { useMission } from '@/hooks/useMission';
import CommandHeader from '@/components/dashboard/CommandHeader';
import TelemetryPanel from '@/components/dashboard/TelemetryPanel';
import EmergencyOps from '@/components/dashboard/EmergencyOps';
import AnalysisPanel from '@/components/dashboard/AnalysisPanel';
import CrewPanel from '@/components/dashboard/CrewPanel';
import MissionTimeline from '@/components/dashboard/MissionTimeline';
import SpacecraftViewport from '@/components/dashboard/SpacecraftViewport';

function App() {
  const { state, connection, control, triggerEmergency, resolveEmergency } = useMission();

  if (!state) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-void-950 bg-grid">
        <div className="flex flex-col items-center gap-4">
          {connection === 'OFFLINE' ? (
            <>
              <AlertCircle className="w-10 h-10 text-critical animate-pulse-slow" />
              <div className="text-center">
                <div className="text-sm font-bold tracking-[0.2em] text-critical">BACKEND OFFLINE</div>
                <div className="text-2xs text-ice-400/50 mt-1 font-mono">
                  Start the FastAPI server: uvicorn app.main:app --port 8000
                </div>
              </div>
            </>
          ) : (
            <>
              <Loader2 className="w-10 h-10 text-ice-300 animate-spin" />
              <div className="text-center">
                <div className="text-sm font-bold tracking-[0.2em] text-ice-200">CONNECTING TO MISSION CONTROL</div>
                <div className="text-2xs text-ice-400/50 mt-1 font-mono">Establishing WebSocket link...</div>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen flex flex-col bg-void-950 bg-grid scanlines overflow-hidden">
      <CommandHeader state={state} connection={connection} onControl={control} />

      <main className="flex-1 min-h-0 flex gap-2 p-2">
        {/* Left column — telemetry + emergency ops */}
        <aside className="w-64 flex flex-col gap-2 min-h-0 flex-shrink-0">
          <div className="flex-1 min-h-0">
            <TelemetryPanel telemetry={state.telemetry} />
          </div>
          <div className="flex-shrink-0">
            <EmergencyOps
              emergencies={state.emergencies}
              onTrigger={triggerEmergency}
              onResolve={resolveEmergency}
            />
          </div>
        </aside>

        {/* Center — 3D spacecraft */}
        <section className="flex-1 min-w-0 panel corner-ticks overflow-hidden">
          <SpacecraftViewport telemetry={state.telemetry} emergencies={state.emergencies} />
        </section>

        {/* Right column — analysis + crew */}
        <aside className="w-72 flex flex-col gap-2 min-h-0 flex-shrink-0">
          <div className="flex-1 min-h-0">
            <AnalysisPanel
              risk={state.risk}
              anomalies={state.anomalies}
              prediction={state.prediction}
              recommendations={state.recommendations}
            />
          </div>
          <div className="flex-1 min-h-0">
            <CrewPanel crew={state.crew} />
          </div>
        </aside>
      </main>

      {/* Bottom — mission timeline (full width) */}
      <footer className="h-32 flex-shrink-0 px-2 pb-2">
        <MissionTimeline events={state.timeline} />
      </footer>
    </div>
  );
}

export default App;
