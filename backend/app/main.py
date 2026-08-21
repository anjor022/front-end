"""FastAPI server — WebSocket mission-state stream + REST control endpoints.

Run:
    uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
"""
from __future__ import annotations

import asyncio
import json
from contextlib import asynccontextmanager

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from .simulation import EmergencyType, MissionState


@asynccontextmanager
async def lifespan(app: FastAPI):
    state = MissionState()
    app.state.mission = state
    task = asyncio.create_task(_sim_loop(state))
    yield
    task.cancel()


async def _sim_loop(state: MissionState) -> None:
    """Background tick — advances the simulation ~10x/sec while running."""
    while True:
        state.tick()
        await asyncio.sleep(0.1)


app = FastAPI(title="Mars Mission Digital Twin", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# REST control
# ---------------------------------------------------------------------------
class SpeedBody(BaseModel):
    speed: float


@app.get("/api/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/api/state")
async def get_state() -> dict:
    return app.state.mission.to_dict()


@app.post("/api/control/{cmd}")
async def control(cmd: str) -> dict:
    s: MissionState = app.state.mission
    if cmd == "play":
        s.play()
    elif cmd == "pause":
        s.pause()
    elif cmd == "step":
        s.step(1.0)
    elif cmd == "reset":
        s.reset()
    else:
        return {"ok": False, "reason": f"unknown command {cmd}"}
    return {"ok": True, "command": cmd, "state": s.to_dict()}


@app.post("/api/speed")
async def set_speed(body: SpeedBody) -> dict:
    s: MissionState = app.state.mission
    s.speed = max(0.25, min(8.0, body.speed))
    return {"ok": True, "speed": s.speed}


@app.post("/api/emergency/{etype}/{action}")
async def emergency(etype: str, action: str) -> dict:
    s: MissionState = app.state.mission
    try:
        e = EmergencyType(etype.upper())
    except ValueError:
        return {"ok": False, "reason": f"unknown emergency {etype}"}
    if action == "trigger":
        return s.trigger_emergency(e)
    if action == "resolve":
        return s.resolve_emergency(e)
    return {"ok": False, "reason": f"unknown action {action}"}


# ---------------------------------------------------------------------------
# WebSocket — streaming mission state
# ---------------------------------------------------------------------------
@app.websocket("/ws")
async def ws_mission(ws: WebSocket) -> None:
    await ws.accept()
    s: MissionState = app.state.mission
    try:
        while True:
            await ws.send_text(json.dumps(s.to_dict()))
            await asyncio.sleep(0.25)
    except WebSocketDisconnect:
        return
    except Exception:
        return
