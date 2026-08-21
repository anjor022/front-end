import { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import type { Emergencies, Telemetry } from '@/types/mission';

export interface ModuleInfo {
  id: string;
  name: string;
  system: string;
}

interface SpacecraftProps {
  telemetry: Telemetry;
  emergencies: Emergencies;
  onSelect: (m: ModuleInfo) => void;
  selectedId: string | null;
}

// ---------------------------------------------------------------------------
// Materials
// ---------------------------------------------------------------------------
function useHullMaterial(color: string, metalness = 0.85, roughness = 0.35) {
  return useMemo(() => new THREE.MeshStandardMaterial({ color, metalness, roughness }), [color, metalness, roughness]);
}

function useGoldMaterial() {
  return useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: '#d4a64a',
        metalness: 0.9,
        roughness: 0.3,
        emissive: '#3a2a10',
        emissiveIntensity: 0.15,
      }),
    [],
  );
}

// ---------------------------------------------------------------------------
// Structural detail helpers
// ---------------------------------------------------------------------------
function StructuralRing({ radius, tube, y, segments = 48 }: { radius: number; tube: number; y: number; segments?: number }) {
  const geom = useMemo(() => new THREE.TorusGeometry(radius, tube, 8, segments), [radius, tube, segments]);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#5a6068', metalness: 0.9, roughness: 0.4 }), []);
  return (
    <mesh geometry={geom} material={mat} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} />
  );
}

function HullPanel({ radius, height, y, color, panels = 12 }: { radius: number; height: number; y: number; color: string; panels?: number }) {
  const mat = useHullMaterial(color);
  const items = useMemo(
    () =>
      Array.from({ length: panels }, (_, i) => {
        const angle = (i / panels) * Math.PI * 2;
        return { angle, x: Math.cos(angle) * radius, z: Math.sin(angle) * radius };
      }),
    [radius, panels],
  );
  const panelWidth = (2 * Math.PI * radius) / panels * 0.92;
  return (
    <group position={[0, y, 0]}>
      {items.map((p, i) => (
        <mesh key={i} position={[p.x, 0, p.z]} rotation={[0, -p.angle, 0]} material={mat}>
          <planeGeometry args={[panelWidth, height]} />
        </mesh>
      ))}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Clickable module wrapper
// ---------------------------------------------------------------------------
function ClickableModule({
  id,
  name,
  system,
  selected,
  onSelect,
  children,
  highlight,
}: {
  id: string;
  name: string;
  system: string;
  selected: boolean;
  onSelect: (m: ModuleInfo) => void;
  children: React.ReactNode;
  highlight?: 'oxygen' | 'power' | null;
}) {
  const [hovered, setHovered] = useState(false);
  const ringColor = highlight === 'oxygen' ? '#ff4d5e' : highlight === 'power' ? '#ffb547' : selected ? '#57c2db' : hovered ? '#8fd9e8' : '#2fa9c8';
  return (
    <group
      onClick={(e) => {
        e.stopPropagation();
        onSelect({ id, name, system });
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = 'auto';
      }}
    >
      {children}
      {/* Selection ring */}
      <mesh position={[0, 0, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.01, 0.02, 32]} />
        <meshBasicMaterial color={ringColor} transparent opacity={selected || hovered || highlight ? 0.8 : 0} />
      </mesh>
      {(selected || hovered) && (
        <Html distanceFactor={8} position={[0, 0, 0]} center className="pointer-events-none">
          <div className="whitespace-nowrap border border-ice-400/50 bg-void-900/90 px-2 py-1 text-2xs font-mono text-ice-200 tracking-wider uppercase">
            {name}
          </div>
        </Html>
      )}
    </group>
  );
}

// ---------------------------------------------------------------------------
// Crew Capsule — conical nose with windows
// ---------------------------------------------------------------------------
function CrewCapsule({ selected, onSelect, highlight, oxygenLeak }: { selected: boolean; onSelect: (m: ModuleInfo) => void; highlight: 'oxygen' | 'power' | null; oxygenLeak: boolean }) {
  const hullMat = useHullMaterial('#d8dce2', 0.8, 0.25);
  const darkMat = useHullMaterial('#3a3f47', 0.7, 0.5);
  const windowMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#1a2a3a', metalness: 0.3, roughness: 0.1, emissive: '#57c2db', emissiveIntensity: 0.3 }), []);
  const leakMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ff4d5e', transparent: true, opacity: 0.6 }), []);

  // Lathe geometry for the capsule cone
  const coneGeom = useMemo(() => {
    const points: THREE.Vector2[] = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      const y = t * 1.2;
      const r = 0.35 * (1 - t * 0.55);
      points.push(new THREE.Vector2(r, y));
    }
    return new THREE.LatheGeometry(points, 32);
  }, []);

  const baseGeom = useMemo(() => new THREE.CylinderGeometry(0.35, 0.38, 0.3, 32), []);

  // Window ring
  const windows = useMemo(
    () => Array.from({ length: 6 }, (_, i) => (i / 6) * Math.PI * 2),
    [],
  );

  return (
    <group position={[0, 2.4, 0]}>
      <ClickableModule id="capsule" name="Crew Capsule" system="Life Support" selected={selected} onSelect={onSelect} highlight={highlight}>
        {/* Nose cone */}
        <mesh geometry={coneGeom} material={hullMat} />
        {/* Capsule base */}
        <mesh geometry={baseGeom} material={hullMat} position={[0, -0.15, 0]} />
        {/* Structural ring at base */}
        <StructuralRing radius={0.38} tube={0.03} y={-0.3} />
        {/* Windows */}
        {windows.map((a, i) => (
          <mesh key={i} position={[Math.cos(a) * 0.28, 0.45, Math.sin(a) * 0.28]} rotation={[0, -a, Math.PI / 2]} material={windowMat}>
            <circleGeometry args={[0.06, 16]} />
          </mesh>
        ))}
        {/* Top antenna stub */}
        <mesh position={[0, 1.25, 0]} material={darkMat}>
          <cylinderGeometry args={[0.02, 0.02, 0.3, 8]} />
        </mesh>
        {/* Oxygen leak particle vent */}
        {oxygenLeak && (
          <mesh position={[0.2, 0.2, 0.2]} material={leakMat}>
            <sphereGeometry args={[0.08, 8, 8]} />
          </mesh>
        )}
      </ClickableModule>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Service Module — main cylindrical body with equipment boxes
// ---------------------------------------------------------------------------
function ServiceModule({ selected, onSelect, highlight, powerFailure }: { selected: boolean; onSelect: (m: ModuleInfo) => void; highlight: 'oxygen' | 'power' | null; powerFailure: boolean }) {
  const hullMat = useHullMaterial('#b8bcc4', 0.85, 0.3);
  const darkMat = useHullMaterial('#4a4f57', 0.8, 0.4);
  const equipMat = useHullMaterial('#6a7078', 0.7, 0.5);
  const radiatorMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#e8a040', metalness: 0.6, roughness: 0.4 }), []);

  const bodyGeom = useMemo(() => new THREE.CylinderGeometry(0.38, 0.38, 1.4, 32), []);
  const taperGeom = useMemo(() => new THREE.CylinderGeometry(0.32, 0.38, 0.2, 32), []);

  // Equipment boxes around the service module
  const boxes = useMemo(
    () =>
      Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return { a, x: Math.cos(a) * 0.4, z: Math.sin(a) * 0.4 };
      }),
    [],
  );

  return (
    <group position={[0, 1.0, 0]}>
      <ClickableModule id="service" name="Service Module" system="Power & Life Support" selected={selected} onSelect={onSelect} highlight={highlight}>
        {/* Main body */}
        <mesh geometry={bodyGeom} material={hullMat} />
        {/* Top taper to capsule */}
        <mesh geometry={taperGeom} material={hullMat} position={[0, 0.8, 0]} />
        {/* Bottom taper to propulsion */}
        <mesh geometry={taperGeom} material={hullMat} position={[0, -0.8, 0]} rotation={[Math.PI, 0, 0]} />
        {/* Structural rings */}
        <StructuralRing radius={0.39} tube={0.025} y={0.6} />
        <StructuralRing radius={0.39} tube={0.025} y={0} />
        <StructuralRing radius={0.39} tube={0.025} y={-0.6} />
        {/* Equipment boxes */}
        {boxes.map((b, i) => (
          <mesh key={i} position={[b.x, (i % 2 === 0 ? 0.25 : -0.25), b.z]} rotation={[0, -b.a, 0]} material={equipMat}>
            <boxGeometry args={[0.12, 0.18, 0.08]} />
          </mesh>
        ))}
        {/* Radiator fins (gold) */}
        {[0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].map((a, i) => (
          <mesh key={i} position={[Math.cos(a) * 0.42, 0, Math.sin(a) * 0.42]} rotation={[0, -a, 0]} material={radiatorMat}>
            <boxGeometry args={[0.04, 0.5, 0.15]} />
          </mesh>
        ))}
        {/* Power failure: darkened equipment */}
        {powerFailure && (
          <mesh position={[0, 0, 0]} material={new THREE.MeshBasicMaterial({ color: '#1a0a0a', transparent: true, opacity: 0.3 })}>
            <cylinderGeometry args={[0.39, 0.39, 1.4, 32]} />
          </mesh>
        )}
      </ClickableModule>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Solar Arrays — compact deployable panels
// ---------------------------------------------------------------------------
function SolarArrays({ selected, onSelect, highlight, illuminated }: { selected: boolean; onSelect: (m: ModuleInfo) => void; highlight: 'oxygen' | 'power' | null; illuminated: boolean }) {
  const panelMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: illuminated ? '#1a3a6a' : '#0a1525',
        metalness: 0.4,
        roughness: 0.3,
        emissive: illuminated ? '#2a5a9a' : '#000000',
        emissiveIntensity: illuminated ? 0.2 : 0,
      }),
    [illuminated],
  );
  const armMat = useHullMaterial('#5a6068', 0.9, 0.4);

  const panels = useMemo(
    () => [
      { angle: 0, offset: 1 },
      { angle: Math.PI, offset: 1 },
    ],
    [],
  );

  return (
    <group position={[0, 1.0, 0]}>
      <ClickableModule id="solar" name="Solar Arrays" system="Power" selected={selected} onSelect={onSelect} highlight={highlight}>
        {panels.map((p, idx) => (
          <group key={idx} rotation={[0, p.angle, 0]}>
            {/* Deployment arm */}
            <mesh position={[0.55, 0, 0]} material={armMat}>
              <boxGeometry args={[0.5, 0.04, 0.04]} />
            </mesh>
            {/* Panel array — 3 segments */}
            {[0, 1, 2].map((s) => (
              <mesh key={s} position={[0.85 + s * 0.42, 0, 0]} material={panelMat}>
                <boxGeometry args={[0.4, 0.02, 0.7]} />
              </mesh>
            ))}
            {/* Panel grid lines */}
            {[0, 1, 2].map((s) => (
              <mesh key={`line-${s}`} position={[0.85 + s * 0.42, 0.011, 0]} material={armMat}>
                <boxGeometry args={[0.4, 0.001, 0.02]} />
              </mesh>
            ))}
          </group>
        ))}
      </ClickableModule>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Communication Hardware — high-gain dish + antennas
// ---------------------------------------------------------------------------
function CommHardware({ selected, onSelect, highlight, commQuality }: { selected: boolean; onSelect: (m: ModuleInfo) => void; highlight: 'oxygen' | 'power' | null; commQuality: number }) {
  const dishMat = useHullMaterial('#c0c4cc', 0.7, 0.3);
  const armMat = useHullMaterial('#4a4f57', 0.9, 0.4);
  const signalMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: commQuality > 70 ? '#3ee08f' : commQuality > 40 ? '#ffb547' : '#ff4d5e',
        transparent: true,
        opacity: 0.5,
      }),
    [commQuality],
  );

  return (
    <group position={[0, 1.7, 0]}>
      <ClickableModule id="comm" name="Communication Array" system="Communications" selected={selected} onSelect={onSelect} highlight={highlight}>
        {/* High-gain dish */}
        <mesh position={[0, 0, 0.45]} rotation={[Math.PI / 6, 0, 0]} material={dishMat}>
          <sphereGeometry args={[0.18, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2.5]} />
        </mesh>
        {/* Dish support arm */}
        <mesh position={[0, 0.05, 0.25]} rotation={[Math.PI / 6, 0, 0]} material={armMat}>
          <cylinderGeometry args={[0.015, 0.015, 0.35, 8]} />
        </mesh>
        {/* Whip antenna 1 */}
        <mesh position={[0.15, 0.25, -0.1]} material={armMat}>
          <cylinderGeometry args={[0.008, 0.008, 0.4, 6]} />
        </mesh>
        {/* Whip antenna 2 */}
        <mesh position={[-0.15, 0.2, -0.15]} material={armMat}>
          <cylinderGeometry args={[0.008, 0.008, 0.35, 6]} />
        </mesh>
        {/* Signal indicator tip */}
        <mesh position={[0, 0.45, -0.1]} material={signalMat}>
          <sphereGeometry args={[0.025, 8, 8]} />
        </mesh>
      </ClickableModule>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Propulsion Module — gold thermal wrapped section
// ---------------------------------------------------------------------------
function PropulsionModule({ selected, onSelect, highlight }: { selected: boolean; onSelect: (m: ModuleInfo) => void; highlight: 'oxygen' | 'power' | null }) {
  const goldMat = useGoldMaterial();
  const darkMat = useHullMaterial('#3a3f47', 0.8, 0.5);

  const bodyGeom = useMemo(() => new THREE.CylinderGeometry(0.34, 0.3, 0.9, 32), []);
  const taperGeom = useMemo(() => new THREE.CylinderGeometry(0.3, 0.34, 0.15, 32), []);

  // Gold thermal wrapping panels
  const wrapPanels = useMemo(
    () => Array.from({ length: 16 }, (_, i) => (i / 16) * Math.PI * 2),
    [],
  );

  return (
    <group position={[0, -0.1, 0]}>
      <ClickableModule id="propulsion" name="Propulsion Module" system="Propulsion" selected={selected} onSelect={onSelect} highlight={highlight}>
        {/* Main gold body */}
        <mesh geometry={bodyGeom} material={goldMat} />
        {/* Top taper */}
        <mesh geometry={taperGeom} material={goldMat} position={[0, 0.525, 0]} />
        {/* Structural rings */}
        <StructuralRing radius={0.35} tube={0.02} y={0.3} />
        <StructuralRing radius={0.33} tube={0.02} y={-0.3} />
        {/* Thermal wrap seams */}
        {wrapPanels.map((a, i) => (
          <mesh key={i} position={[Math.cos(a) * 0.305, 0, Math.sin(a) * 0.305]} rotation={[0, -a, 0]} material={darkMat}>
            <planeGeometry args={[0.02, 0.85]} />
          </mesh>
        ))}
        {/* Horizontal seam lines */}
        {[-0.3, 0, 0.3].map((y, i) => (
          <mesh key={i} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]} material={darkMat}>
            <torusGeometry args={[0.31, 0.005, 4, 32]} />
          </mesh>
        ))}
      </ClickableModule>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Engine / Thruster Cluster
// ---------------------------------------------------------------------------
function EngineCluster({ selected, onSelect, highlight, running }: { selected: boolean; onSelect: (m: ModuleInfo) => void; highlight: 'oxygen' | 'power' | null; running: boolean }) {
  const nozzleMat = useHullMaterial('#2a2e34', 0.9, 0.4);
  const innerMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#1a1a1a', metalness: 0.5, roughness: 0.8 }), []);
  const glowMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: '#57c2db',
        transparent: true,
        opacity: running ? 0.7 : 0.15,
      }),
    [running],
  );

  const nozzles = useMemo(
    () => [
      { x: 0, z: 0, r: 0.12 },
      { x: 0.16, z: 0, r: 0.08 },
      { x: -0.16, z: 0, r: 0.08 },
      { x: 0, z: 0.16, r: 0.08 },
      { x: 0, z: -0.16, r: 0.08 },
    ],
    [],
  );

  return (
    <group position={[0, -0.75, 0]}>
      <ClickableModule id="engine" name="Engine Cluster" system="Propulsion" selected={selected} onSelect={onSelect} highlight={highlight}>
        {nozzles.map((n, i) => (
          <group key={i} position={[n.x, 0, n.z]}>
            {/* Nozzle bell — tapered */}
            <mesh position={[0, -0.1, 0]} material={nozzleMat}>
              <cylinderGeometry args={[n.r * 0.6, n.r, 0.2, 16, 1, true]} />
            </mesh>
            {/* Nozzle inner */}
            <mesh position={[0, -0.1, 0]} material={innerMat}>
              <cylinderGeometry args={[n.r * 0.45, n.r * 0.7, 0.18, 16, 1, true]} />
            </mesh>
            {/* Engine glow */}
            <mesh position={[0, -0.22, 0]} material={glowMat}>
              <circleGeometry args={[n.r * 0.5, 16]} />
            </mesh>
          </group>
        ))}
      </ClickableModule>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Mars — distant red planet
// ---------------------------------------------------------------------------
function Mars() {
  const tex = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 0, 128);
    grad.addColorStop(0, '#a0522d');
    grad.addColorStop(0.5, '#cd5c2d');
    grad.addColorStop(1, '#8b3a1a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 128);
    for (let i = 0; i < 80; i++) {
      ctx.fillStyle = `rgba(60,20,10,${Math.random() * 0.4})`;
      ctx.beginPath();
      ctx.arc(Math.random() * 256, Math.random() * 128, Math.random() * 12, 0, Math.PI * 2);
      ctx.fill();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = THREE.RepeatWrapping;
    return t;
  }, []);

  return (
    <mesh position={[6, -2, -8]}>
      <sphereGeometry args={[2.2, 48, 48]} />
      <meshStandardMaterial map={tex} roughness={0.9} metalness={0} />
    </mesh>
  );
}

// ---------------------------------------------------------------------------
// Stars
// ---------------------------------------------------------------------------
function Stars({ count = 800 }: { count?: number }) {
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 30 + Math.random() * 20;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      arr[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      arr[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      arr[i * 3 + 2] = r * Math.cos(phi);
    }
    return arr;
  }, [count]);

  const geom = useMemo(() => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    return g;
  }, [positions]);

  return (
    <points geometry={geom}>
      <pointsMaterial size={0.08} color="#c2ecf3" transparent opacity={0.7} sizeAttenuation />
    </points>
  );
}

// ---------------------------------------------------------------------------
// Slow auto-rotation
// ---------------------------------------------------------------------------
function RotatingGroup({ children }: { children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 0.08;
  });
  return <group ref={ref}>{children}</group>;
}

// ---------------------------------------------------------------------------
// Main Spacecraft component
// ---------------------------------------------------------------------------
export default function Spacecraft({ telemetry, emergencies, onSelect, selectedId }: SpacecraftProps) {
  return (
    <Canvas camera={{ position: [3.5, 1.5, 4.5], fov: 42 }} dpr={[1, 2]} gl={{ antialias: true }}>
      {/* Lighting — cinematic three-quarter */}
      <ambientLight intensity={0.15} color="#4a6a8a" />
      <directionalLight position={[5, 6, 4]} intensity={1.6} color="#e8f0ff" castShadow />
      <directionalLight position={[-4, 2, -3]} intensity={0.4} color="#57c2db" />
      <pointLight position={[0, 0, 3]} intensity={0.3} color="#57c2db" distance={8} />

      <Stars />
      <Mars />

      <RotatingGroup>
        <CrewCapsule
          selected={selectedId === 'capsule'}
          onSelect={onSelect}
          highlight={emergencies.oxygen_leak ? 'oxygen' : null}
          oxygenLeak={emergencies.oxygen_leak}
        />
        <ServiceModule
          selected={selectedId === 'service'}
          onSelect={onSelect}
          highlight={emergencies.power_failure ? 'power' : null}
          powerFailure={emergencies.power_failure}
        />
        <SolarArrays
          selected={selectedId === 'solar'}
          onSelect={onSelect}
          highlight={emergencies.power_failure ? 'power' : null}
          illuminated={telemetry.solar_illuminated}
        />
        <CommHardware
          selected={selectedId === 'comm'}
          onSelect={onSelect}
          highlight={null}
          commQuality={telemetry.comm}
        />
        <PropulsionModule
          selected={selectedId === 'propulsion'}
          onSelect={onSelect}
          highlight={null}
        />
        <EngineCluster
          selected={selectedId === 'engine'}
          onSelect={onSelect}
          highlight={null}
          running={telemetry.battery > 5}
        />
      </RotatingGroup>

      <OrbitControls
        enablePan={false}
        minDistance={3}
        maxDistance={10}
        minPolarAngle={Math.PI / 6}
        maxPolarAngle={Math.PI - Math.PI / 6}
        autoRotate={false}
      />
    </Canvas>
  );
}
