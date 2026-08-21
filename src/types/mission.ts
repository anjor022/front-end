export type Severity = 'NOMINAL' | 'WARNING' | 'CRITICAL';

export type Phase =
  | 'PRELAUNCH'
  | 'ASCENT'
  | 'CRUISE'
  | 'ORBIT'
  | 'DESCENT'
  | 'LANDED'
  | 'ABORT';

export type ConnectionStatus = 'LIVE' | 'CONNECTING' | 'OFFLINE';

export interface Telemetry {
  oxygen: number;
  pressure: number;
  battery: number;
  temperature: number;
  radiation: number;
  comm: number;
  solar_illuminated: boolean;
}

export interface Emergencies {
  oxygen_leak: boolean;
  power_failure: boolean;
}

export interface CrewMember {
  id: string;
  name: string;
  role: string;
  vitals_ok: boolean;
  status: string;
}

export interface TimelineEvent {
  t: number;
  label: string;
  severity: Severity;
}

export interface Anomaly {
  id: string;
  system: string;
  description: string;
  severity: Severity;
  t: number;
}

export interface RiskFactor {
  name: string;
  weight: number;
}

export interface RiskAssessment {
  score: number;
  level: Severity;
  factors: RiskFactor[];
}

export interface PredictionPoint {
  t: number;
  oxygen: number;
  pressure: number;
  battery: number;
  temperature: number;
  comm: number;
}

export interface Prediction {
  horizon_s: number;
  series: PredictionPoint[];
  verdict: string[];
}

export interface Recommendation {
  priority: Severity;
  system: string;
  action: string;
}

export interface MissionState {
  phase: Phase;
  elapsed: number;
  running: boolean;
  speed: number;
  health: Severity;
  telemetry: Telemetry;
  emergencies: Emergencies;
  crew: CrewMember[];
  timeline: TimelineEvent[];
  anomalies: Anomaly[];
  risk: RiskAssessment;
  prediction: Prediction;
  recommendations: Recommendation[];
}
