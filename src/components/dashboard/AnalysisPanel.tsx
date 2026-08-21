import { AlertOctagon, ArrowRight, Gauge, Lightbulb } from 'lucide-react';
import type { Anomaly, Prediction, Recommendation, RiskAssessment } from '@/types/mission';
import { Panel, SeverityBadge, StatusDot } from '@/components/ui/Primitives';

interface AnalysisProps {
  risk: RiskAssessment;
  anomalies: Anomaly[];
  prediction: Prediction;
  recommendations: Recommendation[];
}

function RiskGauge({ score, level }: { score: number; level: RiskAssessment['level'] }) {
  const pct = Math.min(100, score);
  const color = level === 'NOMINAL' ? '#3ee08f' : level === 'WARNING' ? '#ffb547' : '#ff4d5e';
  const radius = 38;
  const circ = 2 * Math.PI * radius;
  const offset = circ - (pct / 100) * circ * 0.75;
  return (
    <div className="relative flex items-center justify-center py-2">
      <svg width="100" height="100" viewBox="0 0 100 100" className="-rotate-[135deg]">
        <circle cx="50" cy="50" r={radius} fill="none" stroke="rgba(47,169,200,0.1)" strokeWidth="5" strokeDasharray={`${circ * 0.75} ${circ}`} />
        <circle
          cx="50"
          cy="50"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="5"
          strokeDasharray={`${circ * 0.75} ${circ}`}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.5s ease, stroke 0.3s ease', filter: `drop-shadow(0 0 4px ${color})` }}
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="tlm-value text-xl font-bold" style={{ color }}>{Math.round(score)}</span>
        <span className="text-2xs text-ice-400/50 tracking-wider uppercase">Risk</span>
      </div>
    </div>
  );
}

export default function AnalysisPanel({ risk, anomalies, prediction, recommendations }: AnalysisProps) {
  return (
    <div className="flex flex-col gap-2 h-full min-h-0">
      {/* Risk gauge */}
      <Panel title="Risk Assessment" className="flex-shrink-0">
        <div className="flex items-center gap-3 px-3 py-1">
          <RiskGauge score={risk.score} level={risk.level} />
          <div className="flex-1 min-w-0">
            <SeverityBadge severity={risk.level} label={risk.level} />
            <div className="mt-1.5 space-y-0.5">
              {risk.factors.length === 0 ? (
                <div className="text-2xs text-nominal/60 font-mono">No active risk factors</div>
              ) : (
                risk.factors.map((f, i) => (
                  <div key={i} className="flex items-center justify-between text-2xs">
                    <span className="text-ice-300/60 truncate">{f.name}</span>
                    <span className="tlm-value text-warning/80 ml-2">+{f.weight}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </Panel>

      {/* Anomalies */}
      <Panel title="Anomalies" className="flex-shrink-0" right={<span className="text-2xs font-mono text-ice-400/50">{anomalies.length}</span>}>
        <div className="max-h-28 overflow-y-auto">
          {anomalies.length === 0 ? (
            <div className="px-3 py-3 text-2xs text-nominal/50 font-mono flex items-center gap-1.5">
              <StatusDot severity="NOMINAL" />
              No anomalies detected
            </div>
          ) : (
            anomalies.slice().reverse().map((a, i) => (
              <div key={i} className="px-3 py-1.5 border-b border-ice-400/8 last:border-b-0 flex items-start gap-2">
                <AlertOctagon className={`w-3.5 h-3.5 mt-0.5 flex-shrink-0 ${a.severity === 'CRITICAL' ? 'text-critical' : 'text-warning'}`} />
                <div className="min-w-0">
                  <div className="text-2xs font-semibold text-ice-100">{a.system}</div>
                  <div className="text-2xs text-ice-300/50 leading-snug">{a.description}</div>
                  <div className="text-2xs text-ice-400/40 font-mono">T+{a.t.toFixed(1)}s</div>
                </div>
              </div>
            ))
          )}
        </div>
      </Panel>

      {/* Prediction */}
      <Panel title="Predicted State · 60s" className="flex-1 min-h-0">
        <div className="p-3 h-full flex flex-col min-h-0">
          <div className="space-y-1 mb-2">
            {prediction.verdict.map((v, i) => (
              <div key={i} className="flex items-center gap-1.5 text-2xs">
                <ArrowRight className="w-3 h-3 text-ice-400/50 flex-shrink-0" />
                <span className={v.includes('critical') || v.includes('blackout') ? 'text-critical' : v.includes('low') ? 'text-warning' : 'text-nominal/70'}>
                  {v}
                </span>
              </div>
            ))}
          </div>
          {/* Mini sparkline */}
          <PredictionChart series={prediction.series} />
        </div>
      </Panel>

      {/* Recommendations */}
      <Panel title="Recommendations" className="flex-shrink-0">
        <div className="max-h-32 overflow-y-auto">
          {recommendations.map((r, i) => (
            <div key={i} className="px-3 py-1.5 border-b border-ice-400/8 last:border-b-0 flex items-start gap-2">
              <Lightbulb className={`w-3.5 h-3.5 mt-0.5 flex-shrink-0 ${r.priority === 'CRITICAL' ? 'text-critical' : r.priority === 'WARNING' ? 'text-warning' : 'text-nominal'}`} />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-2xs font-semibold text-ice-200">{r.system}</span>
                  <span className={`text-2xs font-mono ${r.priority === 'CRITICAL' ? 'text-critical' : r.priority === 'WARNING' ? 'text-warning' : 'text-nominal'}`}>[{r.priority}]</span>
                </div>
                <div className="text-2xs text-ice-300/60 leading-snug">{r.action}</div>
              </div>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

function PredictionChart({ series }: { series: Prediction['series'] }) {
  if (series.length < 2) return null;
  const w = 200;
  const h = 60;
  const keys: (keyof typeof series[0])[] = ['oxygen', 'battery', 'comm'];
  const colors: Record<string, string> = { oxygen: '#57c2db', battery: '#3ee08f', comm: '#ffb547' };
  const max = 100;
  const min = 0;
  const range = max - min;

  return (
    <div className="flex-1 min-h-0 border border-ice-400/10 bg-void-950/40 p-1">
      <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-full" preserveAspectRatio="none">
        {keys.map((k) => {
          const pts = series
            .map((p, i) => {
              const x = (i / (series.length - 1)) * w;
              const y = h - ((Number(p[k]) - min) / range) * h;
              return `${x},${y}`;
            })
            .join(' ');
          return (
            <polyline
              key={k}
              points={pts}
              fill="none"
              stroke={colors[k]}
              strokeWidth="1.2"
              opacity="0.8"
              vectorEffect="non-scaling-stroke"
            />
          );
        })}
      </svg>
      <div className="flex gap-3 mt-0.5">
        {keys.map((k) => (
          <span key={k} className="flex items-center gap-1 text-2xs text-ice-400/50">
            <span className="w-2 h-0.5" style={{ background: colors[k] }} />
            {k}
          </span>
        ))}
      </div>
    </div>
  );
}
