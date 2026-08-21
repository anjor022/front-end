import { useCallback, useEffect, useRef, useState } from 'react';
import type { ConnectionStatus, MissionState } from '@/types/mission';

const WS_URL = 'ws://localhost:8000/ws';
const API_BASE = 'http://localhost:8000/api';
const RECONNECT_DELAY = 2000;

interface UseMissionReturn {
  state: MissionState | null;
  connection: ConnectionStatus;
  control: (cmd: 'play' | 'pause' | 'step' | 'reset') => Promise<void>;
  setSpeed: (speed: number) => Promise<void>;
  triggerEmergency: (etype: 'OXYGEN_LEAK' | 'POWER_FAILURE') => Promise<void>;
  resolveEmergency: (etype: 'OXYGEN_LEAK' | 'POWER_FAILURE') => Promise<void>;
}

export function useMission(): UseMissionReturn {
  const [state, setState] = useState<MissionState | null>(null);
  const [connection, setConnection] = useState<ConnectionStatus>('CONNECTING');
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const closedByUs = useRef(false);

  const connect = useCallback(() => {
    if (wsRef.current && wsRef.current.readyState <= WebSocket.OPEN) return;
    setConnection('CONNECTING');
    const ws = new WebSocket(WS_URL);
    wsRef.current = ws;

    ws.onopen = () => setConnection('LIVE');

    ws.onmessage = (ev) => {
      try {
        const data = JSON.parse(ev.data) as MissionState;
        setState(data);
      } catch {
        /* ignore malformed frames */
      }
    };

    ws.onclose = () => {
      wsRef.current = null;
      if (closedByUs.current) return;
      setConnection('OFFLINE');
      reconnectTimer.current = setTimeout(connect, RECONNECT_DELAY);
    };

    ws.onerror = () => {
      ws.close();
    };
  }, []);

  useEffect(() => {
    closedByUs.current = false;
    connect();
    return () => {
      closedByUs.current = true;
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
      wsRef.current?.close();
    };
  }, [connect]);

  const post = useCallback(async (path: string) => {
    try {
      await fetch(`${API_BASE}${path}`, { method: 'POST' });
    } catch {
      /* surfaced via connection status */
    }
  }, []);

  const control = useCallback(
    async (cmd: 'play' | 'pause' | 'step' | 'reset') => {
      await post(`/control/${cmd}`);
    },
    [post],
  );

  const setSpeed = useCallback(
    async (speed: number) => {
      try {
        await fetch(`${API_BASE}/speed`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ speed }),
        });
      } catch {
        /* surfaced via connection status */
      }
    },
    [],
  );

  const triggerEmergency = useCallback(
    async (etype: 'OXYGEN_LEAK' | 'POWER_FAILURE') => {
      await post(`/emergency/${etype}/trigger`);
    },
    [post],
  );

  const resolveEmergency = useCallback(
    async (etype: 'OXYGEN_LEAK' | 'POWER_FAILURE') => {
      await post(`/emergency/${etype}/resolve`);
    },
    [post],
  );

  return { state, connection, control, setSpeed, triggerEmergency, resolveEmergency };
}
