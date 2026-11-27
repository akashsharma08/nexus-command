import { useEffect, useMemo, useRef, useState } from "react";
import type { RefObject } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrbitControls, QuadraticBezierLine } from "@react-three/drei";
import {
  AdditiveBlending,
  BackSide,
  DoubleSide,
  QuadraticBezierCurve3,
  Quaternion,
  SRGBColorSpace,
  ShaderMaterial,
  TextureLoader,
  Vector3,
} from "three";
import type { Group, Mesh, MeshBasicMaterial, Texture } from "three";
import { GlassCard } from "../ui/GlassCard.tsx";
import { StatusDot } from "../ui/StatusBadge.tsx";
import { useSystemStore } from "../../store/systemStore.ts";
import type { PanelId } from "../../lib/preferences.ts";
import type { GlobeNode, SystemStatus, TrafficLink } from "../../types/index.ts";

const GLOBE_RADIUS = 1.16;
const MARKER_RADIUS = 1.2;
const globeCamera = { position: [0, 0.35, 3.15] as [number, number, number], fov: 40 };
const globeDpr = [1, 1.75] as [number, number];

const statusColor: Record<SystemStatus, string> = {
  online: "#67e8f9",
  degraded: "#fbbf24",
  offline: "#64748b",
  alert: "#fb7185",
};

function toVector(lat: number, lon: number, radius: number): [number, number, number] {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((lon + 180) * Math.PI) / 180;

  return [
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  ];
}

function arcMid(start: [number, number, number], end: [number, number, number]): [number, number, number] {
  const from = new Vector3(...start);
  const to = new Vector3(...end);
  const mid = from.clone().add(to).multiplyScalar(0.5);
  mid.normalize().multiplyScalar(1.28 + from.distanceTo(to) * 0.38);
  return [mid.x, mid.y, mid.z];
}

function pose(lat: number, lon: number, radius: number) {
  const position = new Vector3(...toVector(lat, lon, radius));
  const quaternion = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), position.clone().normalize());
  return { position, quaternion };
}

function unitRandom(seed: number) {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let next = Math.imul(state ^ (state >>> 15), 1 | state);
    next = (next + Math.imul(next ^ (next >>> 7), 61 | next)) ^ next;
    return ((next ^ (next >>> 14)) >>> 0) / 4294967296;
  };
}

const STAR_POSITIONS = (() => {
  const random = unitRandom(0x5e15);
  const count = 520;
  const array = new Float32Array(count * 3);
  for (let index = 0; index < count; index += 1) {
    const radius = 6 + random() * 4;
    const theta = random() * Math.PI * 2;
    const phi = Math.acos(2 * random() - 1);
    array[index * 3] = radius * Math.sin(phi) * Math.cos(theta);
    array[index * 3 + 1] = radius * Math.cos(phi);
    array[index * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
  }
  return array;
})();

const atmosphereMaterial = new ShaderMaterial({
  uniforms: { uPulse: { value: 1 } },
  vertexShader: `
    varying vec3 vNormal;
    void main() {
      vNormal = normalize(normalMatrix * normal);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform float uPulse;
    varying vec3 vNormal;
    void main() {
      float rim = pow(0.58 - dot(normalize(vNormal), vec3(0.0, 0.0, 1.0)), 2.6);
      gl_FragColor = vec4(0.22, 0.82, 1.0, 1.0) * rim * uPulse;
    }
  `,
  side: BackSide,
  blending: AdditiveBlending,
  transparent: true,
  depthWrite: false,
});

function Starfield() {
  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[STAR_POSITIONS, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#dbeafe" size={0.016} sizeAttenuation transparent opacity={0.8} depthWrite={false} />
    </points>
  );
}

function Atmosphere() {
  useFrame(({ clock }) => {
    const pulse = atmosphereMaterial.uniforms.uPulse;
    if (pulse) pulse.value = 0.82 + Math.sin(clock.elapsedTime * 1.15) * 0.18;
  });

  return (
    <mesh scale={1.1} material={atmosphereMaterial} raycast={() => undefined}>
      <sphereGeometry args={[GLOBE_RADIUS, 64, 64]} />
    </mesh>
  );
}

function useEarthMaps() {
  const [maps, setMaps] = useState<{ night: Texture; bump: Texture } | null>(null);

  useEffect(() => {
    const loader = new TextureLoader();
    let active = true;
    let nightMap: Texture | null = null;
    let bumpMap: Texture | null = null;
    void Promise.all([
      loader.loadAsync("/globe/earth-night.jpg"),
      loader.loadAsync("/globe/earth-topology.png"),
    ]).then(([night, bump]) => {
      nightMap = night;
      bumpMap = bump;
      if (!active) {
        night.dispose();
        bump.dispose();
        return;
      }
      night.colorSpace = SRGBColorSpace;
      night.anisotropy = 8;
      setMaps({ night, bump });
    });
    return () => {
      active = false;
      nightMap?.dispose();
      bumpMap?.dispose();
    };
  }, []);

  return maps;
}

function EarthSurface() {
  const maps = useEarthMaps();

  if (!maps) {
    return (
      <mesh>
        <sphereGeometry args={[GLOBE_RADIUS, 32, 32]} />
        <meshBasicMaterial color="#071422" />
      </mesh>
    );
  }

  return (
    <mesh>
      <sphereGeometry args={[GLOBE_RADIUS, 96, 96]} />
      <meshStandardMaterial
        map={maps.night}
        emissiveMap={maps.night}
        emissive="#9fd8ff"
        emissiveIntensity={0.45}
        color="#f4fbff"
        roughness={0.78}
        metalness={0.04}
        bumpMap={maps.bump}
        bumpScale={0.05}
      />
    </mesh>
  );
}

function ActivityPulse({ active, phase, rate }: { active: boolean; phase: number; rate: number }) {
  const mesh = useRef<Mesh>(null);
  const material = useRef<MeshBasicMaterial>(null);

  useFrame(({ clock }) => {
    if (!mesh.current || !material.current || !active) return;
    const cycle = (clock.elapsedTime * rate + phase) % 1;
    const scale = 0.55 + cycle * 2.4;
    mesh.current.scale.set(scale, scale, 1);
    material.current.opacity = (1 - cycle) * 0.62;
  });

  if (!active) return null;

  return (
    <mesh ref={mesh} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.012, 0]} raycast={() => undefined}>
      <ringGeometry args={[0.05, 0.064, 40]} />
      <meshBasicMaterial
        ref={material}
        color="#22d3ee"
        transparent
        opacity={0.5}
        blending={AdditiveBlending}
        depthWrite={false}
        side={DoubleSide}
        toneMapped={false}
      />
    </mesh>
  );
}

function CityCard({
  node,
  pinned,
  onSelect,
  onHover,
}: {
  node: GlobeNode;
  pinned: boolean;
  onSelect: (id: string) => void;
  onHover: (hovering: boolean) => void;
}) {
  const dark = node.status === "offline";

  return (
      <div
        role="button"
        tabIndex={0}
        aria-label={`${node.name}, ${node.region}, ${node.status}`}
        onMouseEnter={() => onHover(true)}
        onMouseLeave={() => onHover(false)}
        onClick={(event) => {
          event.stopPropagation();
          onSelect(node.id);
        }}
        onKeyDown={(event) => {
          if (event.key !== "Enter" && event.key !== " ") return;
          event.preventDefault();
          onSelect(node.id);
        }}
        className={
          pinned
            ? "w-44 cursor-pointer rounded-lg border border-cyan-200/50 bg-[#061018]/92 px-2.5 py-2 text-left shadow-[0_0_28px_rgba(34,211,238,0.28)] backdrop-blur-md"
            : "w-44 cursor-pointer rounded-lg border border-cyan-400/25 bg-[#061018]/88 px-2.5 py-2 text-left shadow-[0_0_18px_rgba(34,211,238,0.16)] backdrop-blur-md"
        }
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[12px] font-medium text-cyan-50">{node.name}</p>
            <p className="font-mono text-[10px] tracking-wide text-slate-400">{node.region}</p>
          </div>
          <span className="inline-flex items-center gap-1 text-[10px] tracking-wide text-slate-300 uppercase">
            <StatusDot status={node.status} />
            {node.status}
          </span>
        </div>
        <dl className="mt-2 grid grid-cols-3 gap-1 font-mono text-[10px]">
          <div>
            <dt className="text-slate-500">Load</dt>
            <dd className="text-cyan-100">{dark ? "—" : `${Math.round(node.load)}%`}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Latency</dt>
            <dd className="text-cyan-100">{dark ? "—" : `${Math.round(node.latencyMs)} ms`}</dd>
          </div>
          <div>
            <dt className="text-slate-500">Traffic</dt>
            <dd className="text-cyan-100">{dark ? "dark" : `${Math.round(node.throughput)}`}</dd>
          </div>
        </dl>
        <p className="mt-1.5 truncate font-mono text-[10px] text-slate-500">{node.operator}</p>
      </div>
  );
}

interface MarkerProps {
  node: GlobeNode;
  selected: boolean;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
}

function NodeMarker({ node, selected, onSelect, onHover }: MarkerProps) {
  const placement = useMemo(() => pose(node.lat, node.lon, MARKER_RADIUS), [node.lat, node.lon]);
  const live = node.status !== "offline";
  const rate = 0.45 + Math.min(node.load, 95) / 90;

  return (
    <group position={placement.position} quaternion={placement.quaternion}>
      <mesh
        onClick={(event) => {
          event.stopPropagation();
          onSelect(node.id);
        }}
        onPointerOver={(event) => {
          event.stopPropagation();
          onHover(node.id);
        }}
        onPointerOut={() => onHover(null)}
      >
        <sphereGeometry args={[0.085, 16, 16]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      <mesh raycast={() => undefined}>
        <sphereGeometry args={[selected ? 0.034 : 0.024, 20, 20]} />
        <meshBasicMaterial color={live ? "#f4fdff" : statusColor.offline} toneMapped={false} />
      </mesh>
      <mesh raycast={() => undefined}>
        <sphereGeometry args={[selected ? 0.07 : 0.05, 20, 20]} />
        <meshBasicMaterial
          color={live ? "#22d3ee" : "#334155"}
          transparent
          opacity={live ? 0.45 : 0.35}
          blending={AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      {live && node.status !== "online" ? (
        <mesh raycast={() => undefined}>
          <sphereGeometry args={[0.016, 12, 12]} />
          <meshBasicMaterial color={statusColor[node.status]} toneMapped={false} />
        </mesh>
      ) : null}
      <ActivityPulse active={live} phase={0} rate={rate} />
      <ActivityPulse active={live} phase={0.5} rate={rate} />
    </group>
  );
}

function DataPackets({
  curve,
  color,
  speed,
  emphasized,
}: {
  curve: QuadraticBezierCurve3;
  color: string;
  speed: number;
  emphasized: boolean;
}) {
  const packets = useRef<Array<Mesh | null>>([]);

  useFrame(({ clock }) => {
    packets.current.forEach((mesh, index) => {
      if (!mesh) return;
      const progress = (clock.elapsedTime * speed + index / packets.current.length) % 1;
      mesh.position.copy(curve.getPoint(progress));
      const lift = Math.sin(progress * Math.PI);
      mesh.scale.setScalar((emphasized ? 1.25 : 1) * (0.75 + lift * 0.55));
    });
  });

  return (
    <>
      {[0, 1, 2].map((index) => (
        <mesh
          key={index}
          ref={(node) => {
            packets.current[index] = node;
          }}
          raycast={() => undefined}
        >
          <sphereGeometry args={[0.018, 12, 12]} />
          <meshBasicMaterial color={color} toneMapped={false} />
          <mesh raycast={() => undefined}>
            <sphereGeometry args={[0.04, 10, 10]} />
            <meshBasicMaterial
              color={color}
              transparent
              opacity={0.35}
              blending={AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
            />
          </mesh>
        </mesh>
      ))}
    </>
  );
}

function TrafficArc({
  link,
  from,
  to,
  highlighted,
}: {
  link: TrafficLink;
  from: GlobeNode;
  to: GlobeNode;
  highlighted: boolean;
}) {
  const start = useMemo(() => toVector(from.lat, from.lon, MARKER_RADIUS), [from.lat, from.lon]);
  const end = useMemo(() => toVector(to.lat, to.lon, MARKER_RADIUS), [to.lat, to.lon]);
  const mid = useMemo(() => arcMid(start, end), [start, end]);
  const curve = useMemo(
    () => new QuadraticBezierCurve3(new Vector3(...start), new Vector3(...mid), new Vector3(...end)),
    [start, end, mid],
  );
  const live = link.status !== "offline";
  const color = link.status === "online" ? "#22d3ee" : statusColor[link.status];

  return (
    <group>
      {live ? (
        <QuadraticBezierLine
          start={start}
          end={end}
          mid={mid}
          color="#67e8f9"
          lineWidth={highlighted ? 6 : 3.4}
          transparent
          opacity={highlighted ? 0.28 : 0.12}
          raycast={() => undefined}
        />
      ) : null}
      <QuadraticBezierLine
        start={start}
        end={end}
        mid={mid}
        color={color}
        lineWidth={highlighted ? 2.1 : 1.05}
        transparent
        opacity={highlighted ? 0.95 : live ? 0.5 : 0.22}
        raycast={() => undefined}
      />
      {live ? (
        <DataPackets
          curve={curve}
          color={color}
          speed={0.14 + Math.min(link.mbps, 1600) / 8000}
          emphasized={highlighted}
        />
      ) : null}
    </group>
  );
}

const cardAnchor = new Vector3();
const cardOrigin = new Vector3();
const cardRadial = new Vector3();
const cardToward = new Vector3();

interface EarthProps {
  nodes: GlobeNode[];
  links: TrafficLink[];
  selectedNodeId: string | null;
  hoveredId: string | null;
  cardHover: boolean;
  cardRefs: RefObject<Map<string, HTMLDivElement>>;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
}

function Earth({ nodes, links, selectedNodeId, hoveredId, cardHover, cardRefs, onSelect, onHover }: EarthProps) {
  const spin = useRef<Group>(null);
  const dragging = useRef(false);
  const camera = useThree((state) => state.camera);
  const viewport = useThree((state) => state.size);

  useFrame((_, delta) => {
    const group = spin.current;
    if (!group) return;
    if (!dragging.current && !hoveredId && !cardHover) group.rotation.y += delta * 0.055;
    group.updateMatrixWorld();
    cardOrigin.setFromMatrixPosition(group.matrixWorld);
    cardToward.copy(camera.position).sub(cardOrigin).normalize();

    cardRefs.current?.forEach((element, id) => {
      const node = nodes.find((item) => item.id === id);
      if (!node) return;
      cardAnchor.set(...toVector(node.lat, node.lon, MARKER_RADIUS)).applyMatrix4(group.matrixWorld);
      cardRadial.copy(cardAnchor).sub(cardOrigin).normalize();
      const facing = cardRadial.dot(cardToward) > 0.05;
      const projected = cardAnchor.project(camera);
      const x = (projected.x * 0.5 + 0.5) * viewport.width;
      const y = (-projected.y * 0.5 + 0.5) * viewport.height;
      const visible = facing && projected.z < 1;
      element.style.visibility = visible ? "visible" : "hidden";
      element.style.transform = `translate(${x}px, ${y}px) translate(-50%, 14px)`;
    });
  });

  return (
    <>
      <Starfield />
      <group ref={spin}>
        <EarthSurface />
        <Atmosphere />
        {links.map((link) => {
          const from = nodes.find((node) => node.id === link.fromId);
          const to = nodes.find((node) => node.id === link.toId);
          if (!from || !to) return null;
          return (
            <TrafficArc
              key={link.id}
              link={link}
              from={from}
              to={to}
              highlighted={selectedNodeId === from.id || selectedNodeId === to.id}
            />
          );
        })}
        {nodes.map((node) => (
          <NodeMarker
            key={node.id}
            node={node}
            selected={node.id === selectedNodeId}
            onSelect={onSelect}
            onHover={onHover}
          />
        ))}
      </group>
      <OrbitControls
        enablePan={false}
        enableDamping
        dampingFactor={0.08}
        minDistance={2.15}
        maxDistance={4.8}
        onStart={() => {
          dragging.current = true;
        }}
        onEnd={() => {
          dragging.current = false;
        }}
      />
    </>
  );
}

export function GlobeView({ dragId }: { dragId?: PanelId }) {
  const nodes = useSystemStore((state) => state.nodes);
  const links = useSystemStore((state) => state.links);
  const selectedNodeId = useSystemStore((state) => state.selectedNodeId);
  const selectNode = useSystemStore((state) => state.selectNode);
  const selected = nodes.find((node) => node.id === selectedNodeId);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [cardHover, setCardHover] = useState(false);
  const cardRefs = useRef(new Map<string, HTMLDivElement>());
  const cardNodes = nodes.filter((node) => node.id === selectedNodeId || node.id === hoveredId);

  useEffect(() => {
    // The WebGL canvas sizes itself from a resize observation. Fire one after layout.
    const kick = () => window.dispatchEvent(new Event("resize"));
    const frame = window.requestAnimationFrame(kick);
    const timer = window.setTimeout(kick, 60);
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, []);

  return (
    <GlassCard
      dragId={dragId}
      title="Global mesh"
      action={
        selected ? (
          <span className="font-mono text-[11px] text-cyan-200/70">
            {selected.name} · {selected.region}
          </span>
        ) : null
      }
      className="min-h-[540px]"
    >
      <div className="relative h-[480px] overflow-hidden rounded-xl bg-[#03070d]">
        <Canvas className="h-full w-full" camera={globeCamera} dpr={globeDpr}>
          <color attach="background" args={["#03070d"]} />
          <ambientLight intensity={0.35} />
          <directionalLight position={[4.2, 1.8, 2.6]} intensity={2.4} color="#f5fbff" />
          <pointLight position={[-3.5, -1.2, -2.4]} intensity={6} color="#38bdf8" distance={14} />
          <Earth
            nodes={nodes}
            links={links}
            selectedNodeId={selectedNodeId}
            hoveredId={hoveredId}
            cardHover={cardHover}
            cardRefs={cardRefs}
            onSelect={selectNode}
            onHover={setHoveredId}
          />
        </Canvas>
        <div className="pointer-events-none absolute inset-0 rounded-xl shadow-[inset_0_0_90px_rgba(2,6,12,0.45)]" />
        <div className="pointer-events-none absolute inset-0">
          {cardNodes.map((node) => (
            <div
              key={node.id}
              ref={(element) => {
                if (element) cardRefs.current.set(node.id, element);
                else cardRefs.current.delete(node.id);
              }}
              className="pointer-events-auto absolute top-0 left-0"
              style={{ visibility: "hidden" }}
            >
              <CityCard
                node={node}
                pinned={node.id === selectedNodeId}
                onSelect={selectNode}
                onHover={setCardHover}
              />
            </div>
          ))}
        </div>
      </div>
    </GlassCard>
  );
}
