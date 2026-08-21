"""Simulation engine — the single source of truth for mission state.

No random noise is added to telemetry; all values evolve deterministically
from the physical model so the frontend never displays fabricated data.
Emergencies (oxygen leak, power failure) perturb the model in a physically
believable way and are fully reversible when resolved.
"""
from __future__ import annotations

import math
import time
from dataclasses import dataclass, field
from enum import Enum
from typing import Any


class Phase(str, Enum):
    PRELAUNCH = "PRELAUNCH"
    ASCENT = "ASCENT"
    CRUISE = "CRUISE"
    ORBIT = "ORBIT"
    DESCENT = "DESCENT"
    LANDED = "LANDED"
    ABORT = "ABORT"


class Severity(str, Enum):
    NOMINAL = "NOMINAL"
    WARNING = "WARNING"
    CRITICAL = "CRITICAL"


class EmergencyType(str, Enum):
    OXYGEN_LEAK = "OXYGEN_LEAK"
    POWER_FAILURE = "POWER_FAILURE"


# ---------------------------------------------------------------------------
# Physical / mission constants (SI-ish units, deliberately compact)
# ---------------------------------------------------------------------------
CREW_SIZE = 4
MISSION_START_EPOCH = 0.0  # mission-elapsed seconds; set on first tick

# Telemetry baselines
O2_NOMINAL = 100.0          # % tank capacity
O2_DRAIN_NOMINAL = 0.012     # %/s crew consumption
O2_LEAK_RATE = 0.45          # %/s additional drain while leak active
PRESSURE_NOMINAL = 101.3     # kPa cabin
BATTERY_NOMINAL = 100.0      # % charge
BATTERY_DRAIN_NOMINAL = 0.05 # %/s
SOLAR_OUTPUT_NOMINAL = 0.09  # %/s recharge when arrays healthy & illuminated
TEMP_NOMINAL = 21.0          # °C cabin
RADIATION_NOMINAL = 0.12     # mSv/h
COMM_NOMINAL = 98.0          # % link quality

# Thresholds for status escalation
O2_WARN, O2_CRIT = 60.0, 30.0
PRESS_WARN, PRESS_CRIT = 85.0, 70.0
BATT_WARN, BATT_CRIT = 40.0, 15.0
TEMP_WARN, TEMP_CRIT = 28.0, 35.0
COMM_WARN, COMM_CRIT = 70.0, 40.0
RAD_WARN, RAD_CRIT = 0.4, 1.0


def _severity(value: float, warn: float, crit: float, invert: bool = False) -> Severity:
    """Map a value to a severity. If invert, lower is worse (oxygen, battery)."""
    if invert:
        if value <= crit:
            return Severity.CRITICAL
        if value <= warn:
            return Severity.WARNING
    else:
        if value >= crit:
            return Severity.CRITICAL
        if value >= warn:
            return Severity.WARNING
    return Severity.NOMINAL


@dataclass
class CrewMember:
    id: str
    name: str
    role: str
    vitals_ok: bool = True
    status: str = "Nominal"


@dataclass
class TimelineEvent:
    t: float
    label: str
    severity: Severity = Severity.NOMINAL


@dataclass
class Anomaly:
    id: str
    system: str
    description: str
    severity: Severity
    t: float


@dataclass
class MissionState:
    phase: Phase = Phase.PRELAUNCH
    elapsed: float = 0.0
    running: bool = False
    speed: float = 1.0

    # Telemetry
    oxygen: float = O2_NOMINAL
    pressure: float = PRESSURE_NOMINAL
    battery: float = BATTERY_NOMINAL
    temperature: float = TEMP_NOMINAL
    radiation: float = RADIATION_NOMINAL
    comm: float = COMM_NOMINAL
    solar_illuminated: bool = True

    # Emergencies
    oxygen_leak: bool = False
    power_failure: bool = False

    # Derived
    health: Severity = Severity.NOMINAL

    crew: list[CrewMember] = field(default_factory=list)
    timeline: list[TimelineEvent] = field(default_factory=list)
    anomalies: list[Anomaly] = field(default_factory=list)

    # internal
    _last_tick: float = field(default=0.0, repr=False)

    def __post_init__(self) -> None:
        if not self.crew:
            self.crew = [
                CrewMember("C-1", "Cmdr. A. Reyes", "Commander"),
                CrewMember("C-2", "Lt. M. Okafor", "Pilot"),
                CrewMember("C-3", "Dr. S. Lindqvist", "Flight Surgeon"),
                CrewMember("C-4", "Eng. T. Nakamura", "Systems Engineer"),
            ]
        if not self.timeline:
            self.timeline.append(TimelineEvent(0.0, "Mission initialized", Severity.NOMINAL))

    # ------------------------------------------------------------------ update
    def tick(self, now: float | None = None) -> None:
        """Advance the simulation by real elapsed seconds * speed."""
        if now is None:
            now = time.time()
        dt = (now - self._last_tick) if self._last_tick else 0.0
        self._last_tick = now
        if not self.running or dt <= 0:
            return
        dt *= self.speed
        self.elapsed += dt
        self._evolve(dt)
        self._recompute_health()

    def _evolve(self, dt: float) -> None:
        # Oxygen
        drain = O2_DRAIN_NOMINAL
        if self.oxygen_leak:
            drain += O2_LEAK_RATE
        self.oxygen = max(0.0, self.oxygen - drain * dt)

        # Pressure tracks oxygen ratio (simplified gas law analogue)
        ratio = self.oxygen / O2_NOMINAL
        target_pressure = PRESSURE_NOMINAL * (0.4 + 0.6 * ratio)
        if self.oxygen_leak:
            target_pressure *= 0.92  # leak depressurises faster
        self.pressure += (target_pressure - self.pressure) * min(1.0, dt * 0.5)

        # Battery / power
        recharge = 0.0
        if not self.power_failure and self.solar_illuminated:
            recharge = SOLAR_OUTPUT_NOMINAL
        net = BATTERY_DRAIN_NOMINAL - recharge
        self.battery = max(0.0, min(100.0, self.battery - net * dt))

        # Temperature rises when power systems stressed
        temp_target = TEMP_NOMINAL
        if self.power_failure:
            temp_target = 16.0  # heating fails -> cold soak
        elif self.battery < BATT_WARN:
            temp_target = 29.0  # thermal management degraded
        self.temperature += (temp_target - self.temperature) * min(1.0, dt * 0.2)

        # Radiation slowly varies with a deterministic sinusoid (no noise)
        self.radiation = RADIATION_NOMINAL + 0.08 * math.sin(self.elapsed * 0.05)
        if self.power_failure:
            self.radiation += 0.15  # shielding reduced

        # Comms degrade with power loss
        comm_target = COMM_NOMINAL
        if self.power_failure:
            comm_target = 35.0
        elif self.battery < BATT_WARN:
            comm_target = 75.0
        self.comm += (comm_target - self.comm) * min(1.0, dt * 0.4)

        # Phase progression (simple mission timeline)
        self._advance_phase()

        # Crew vitals react to environment
        for c in self.crew:
            if self.oxygen < O2_CRIT or self.pressure < PRESS_CRIT:
                c.vitals_ok = False
                c.status = "Critical vitals"
            elif self.oxygen < O2_WARN or self.pressure < PRESS_WARN:
                c.vitals_ok = True
                c.status = "Elevated stress"
            else:
                c.vitals_ok = True
                c.status = "Nominal"

    def _advance_phase(self) -> None:
        thresholds = [
            (10.0, Phase.ASCENT, "Liftoff — ascent burn"),
            (45.0, Phase.CRUISE, "Trans-Mars cruise"),
            (180.0, Phase.ORBIT, "Mars orbit insertion"),
            (240.0, Phase.DESCENT, "Atmospheric descent"),
            (300.0, Phase.LANDED, "Surface landing confirmed"),
        ]
        for t, phase, label in thresholds:
            if self.elapsed >= t and self.phase.value != phase.value:
                self.phase = phase
                self.timeline.append(TimelineEvent(round(self.elapsed, 1), label, Severity.NOMINAL))
                break

    def _recompute_health(self) -> None:
        severities = [
            _severity(self.oxygen, O2_WARN, O2_CRIT, invert=True),
            _severity(self.pressure, PRESS_WARN, PRESS_CRIT, invert=True),
            _severity(self.battery, BATT_WARN, BATT_CRIT, invert=True),
            _severity(self.temperature, TEMP_WARN, TEMP_CRIT),
            _severity(self.comm, COMM_WARN, COMM_CRIT, invert=True),
            _severity(self.radiation, RAD_WARN, RAD_CRIT),
        ]
        if self.oxygen_leak or self.power_failure:
            severities.append(Severity.CRITICAL)
        rank = {Severity.NOMINAL: 0, Severity.WARNING: 1, Severity.CRITICAL: 2}
        worst = max(severities, key=lambda s: rank[s])
        self.health = worst

    # ------------------------------------------------------------------ control
    def play(self) -> None:
        if not self.running:
            self.running = True
            self._last_tick = time.time()
            if self.phase is Phase.PRELAUNCH and self.elapsed == 0.0:
                self.timeline.append(TimelineEvent(0.0, "Mission started", Severity.NOMINAL))

    def pause(self) -> None:
        self.running = False

    def step(self, seconds: float = 1.0) -> None:
        was_running = self.running
        self.running = True
        self._last_tick = time.time()
        self.tick()
        self.elapsed += seconds
        self._evolve(seconds)
        self._recompute_health()
        self.running = was_running

    def reset(self) -> None:
        self.phase = Phase.PRELAUNCH
        self.elapsed = 0.0
        self.running = False
        self.oxygen = O2_NOMINAL
        self.pressure = PRESSURE_NOMINAL
        self.battery = BATTERY_NOMINAL
        self.temperature = TEMP_NOMINAL
        self.radiation = RADIATION_NOMINAL
        self.comm = COMM_NOMINAL
        self.oxygen_leak = False
        self.power_failure = False
        self.health = Severity.NOMINAL
        self.anomalies.clear()
        self.timeline.clear()
        self.timeline.append(TimelineEvent(0.0, "Mission reset", Severity.NOMINAL))
        for c in self.crew:
            c.vitals_ok = True
            c.status = "Nominal"

    def trigger_emergency(self, etype: EmergencyType) -> dict[str, Any]:
        if etype is EmergencyType.OXYGEN_LEAK:
            if self.oxygen_leak:
                return {"ok": False, "reason": "Oxygen leak already active"}
            self.oxygen_leak = True
            self.anomalies.append(
                Anomaly("ANOX", "Life Support", "Oxygen leak detected — tank breach", Severity.CRITICAL, round(self.elapsed, 1))
            )
            self.timeline.append(TimelineEvent(round(self.elapsed, 1), "EMERGENCY: Oxygen leak", Severity.CRITICAL))
            return {"ok": True, "emergency": etype.value, "action": "triggered"}
        if etype is EmergencyType.POWER_FAILURE:
            if self.power_failure:
                return {"ok": False, "reason": "Power failure already active"}
            self.power_failure = True
            self.solar_illuminated = False
            self.anomalies.append(
                Anomaly("ANPW", "Power", "Solar array failure — main bus offline", Severity.CRITICAL, round(self.elapsed, 1))
            )
            self.timeline.append(TimelineEvent(round(self.elapsed, 1), "EMERGENCY: Power failure", Severity.CRITICAL))
            return {"ok": True, "emergency": etype.value, "action": "triggered"}
        return {"ok": False, "reason": "unknown emergency"}

    def resolve_emergency(self, etype: EmergencyType) -> dict[str, Any]:
        if etype is EmergencyType.OXYGEN_LEAK:
            if not self.oxygen_leak:
                return {"ok": False, "reason": "No oxygen leak active"}
            self.oxygen_leak = False
            self.timeline.append(TimelineEvent(round(self.elapsed, 1), "RESOLVED: Oxygen leak sealed", Severity.NOMINAL))
            return {"ok": True, "emergency": etype.value, "action": "resolved"}
        if etype is EmergencyType.POWER_FAILURE:
            if not self.power_failure:
                return {"ok": False, "reason": "No power failure active"}
            self.power_failure = False
            self.solar_illuminated = True
            self.timeline.append(TimelineEvent(round(self.elapsed, 1), "RESOLVED: Power restored", Severity.NOMINAL))
            return {"ok": True, "emergency": etype.value, "action": "resolved"}
        return {"ok": False, "reason": "unknown emergency"}

    # ------------------------------------------------------------------ analysis
    def risk_assessment(self) -> dict[str, Any]:
        """Deterministic risk score 0-100 from current telemetry deltas."""
        factors: list[tuple[str, float]] = []
        score = 0.0
        if self.oxygen < O2_WARN:
            factors.append(("Oxygen depletion", 25 if self.oxygen < O2_CRIT else 12))
        if self.pressure < PRESS_WARN:
            factors.append(("Cabin depressurization", 20 if self.pressure < PRESS_CRIT else 10))
        if self.battery < BATT_WARN:
            factors.append(("Battery depletion", 25 if self.battery < BATT_CRIT else 12))
        if self.temperature > TEMP_WARN:
            factors.append(("Thermal excursion", 15 if self.temperature > TEMP_CRIT else 8))
        if self.comm < COMM_WARN:
            factors.append(("Comms degradation", 12 if self.comm < COMM_CRIT else 6))
        if self.radiation > RAD_WARN:
            factors.append(("Radiation exposure", 15 if self.radiation > RAD_CRIT else 7))
        if self.oxygen_leak:
            factors.append(("Active oxygen leak", 20))
        if self.power_failure:
            factors.append(("Active power failure", 20))
        score = min(100.0, sum(w for _, w in factors))
        if score >= 60:
            level = Severity.CRITICAL
        elif score >= 25:
            level = Severity.WARNING
        else:
            level = Severity.NOMINAL
        return {
            "score": round(score, 1),
            "level": level.value,
            "factors": [{"name": n, "weight": w} for n, w in factors],
        }

    def predict(self, horizon_s: float = 60.0) -> dict[str, Any]:
        """Project current trends forward by horizon_s without mutating state."""
        steps = 10
        dt = horizon_s / steps
        o2, pr, ba, te, co = self.oxygen, self.pressure, self.battery, self.temperature, self.comm
        series: list[dict[str, float]] = []
        for i in range(steps + 1):
            series.append({"t": round(self.elapsed + i * dt, 1), "oxygen": round(o2, 1), "pressure": round(pr, 1), "battery": round(ba, 1), "temperature": round(te, 1), "comm": round(co, 1)})
            drain = O2_DRAIN_NOMINAL + (O2_LEAK_RATE if self.oxygen_leak else 0)
            o2 = max(0.0, o2 - drain * dt)
            ratio = o2 / O2_NOMINAL
            pr_target = PRESSURE_NOMINAL * (0.4 + 0.6 * ratio) * (0.92 if self.oxygen_leak else 1.0)
            pr += (pr_target - pr) * min(1.0, dt * 0.5)
            recharge = SOLAR_OUTPUT_NOMINAL if (not self.power_failure and self.solar_illuminated) else 0.0
            ba = max(0.0, min(100.0, ba - (BATTERY_DRAIN_NOMINAL - recharge) * dt))
            te_target = 16.0 if self.power_failure else (29.0 if ba < BATT_WARN else TEMP_NOMINAL)
            te += (te_target - te) * min(1.0, dt * 0.2)
            co_target = 35.0 if self.power_failure else (75.0 if ba < BATT_WARN else COMM_NOMINAL)
            co += (co_target - co) * min(1.0, dt * 0.4)
        # Summary verdict
        end = series[-1]
        verdicts: list[str] = []
        if end["oxygen"] < O2_CRIT:
            verdicts.append("Oxygen critical within horizon")
        elif end["oxygen"] < O2_WARN:
            verdicts.append("Oxygen low within horizon")
        if end["battery"] < BATT_CRIT:
            verdicts.append("Battery critical within horizon")
        if end["comm"] < COMM_CRIT:
            verdicts.append("Comms blackout within horizon")
        if not verdicts:
            verdicts.append("All systems nominal within horizon")
        return {"horizon_s": horizon_s, "series": series, "verdict": verdicts}

    def recommendations(self) -> list[dict[str, str]]:
        recs: list[dict[str, str]] = []
        if self.oxygen_leak:
            recs.append({"priority": "CRITICAL", "system": "Life Support", "action": "Isolate affected O2 tank and initiate cabin seal protocol"})
        if self.oxygen < O2_WARN and not self.oxygen_leak:
            recs.append({"priority": "WARNING", "system": "Life Support", "action": "Reduce crew activity to lower O2 consumption"})
        if self.power_failure:
            recs.append({"priority": "CRITICAL", "system": "Power", "action": "Switch to battery backup and shed non-essential loads"})
        if self.battery < BATT_WARN and not self.power_failure:
            recs.append({"priority": "WARNING", "system": "Power", "action": "Reorient solar arrays for maximum illumination"})
        if self.comm < COMM_WARN:
            recs.append({"priority": "WARNING", "system": "Communications", "action": "Switch to backup high-gain antenna"})
        if self.radiation > RAD_WARN:
            recs.append({"priority": "WARNING", "system": "Radiation", "action": "Move crew to shielded storm shelter"})
        if self.temperature > TEMP_WARN:
            recs.append({"priority": "WARNING", "system": "Thermal", "action": "Activate auxiliary cooling loop"})
        if not recs:
            recs.append({"priority": "NOMINAL", "system": "All", "action": "Continue nominal mission operations"})
        return recs

    # ------------------------------------------------------------------ export
    def to_dict(self) -> dict[str, Any]:
        return {
            "phase": self.phase.value,
            "elapsed": round(self.elapsed, 1),
            "running": self.running,
            "speed": self.speed,
            "health": self.health.value,
            "telemetry": {
                "oxygen": round(self.oxygen, 2),
                "pressure": round(self.pressure, 2),
                "battery": round(self.battery, 2),
                "temperature": round(self.temperature, 2),
                "radiation": round(self.radiation, 3),
                "comm": round(self.comm, 2),
                "solar_illuminated": self.solar_illuminated,
            },
            "emergencies": {
                "oxygen_leak": self.oxygen_leak,
                "power_failure": self.power_failure,
            },
            "crew": [{"id": c.id, "name": c.name, "role": c.role, "vitals_ok": c.vitals_ok, "status": c.status} for c in self.crew],
            "timeline": [{"t": e.t, "label": e.label, "severity": e.severity.value} for e in self.timeline[-30:]],
            "anomalies": [{"id": a.id, "system": a.system, "description": a.description, "severity": a.severity.value, "t": a.t} for a in self.anomalies[-20:]],
            "risk": self.risk_assessment(),
            "prediction": self.predict(),
            "recommendations": self.recommendations(),
        }
