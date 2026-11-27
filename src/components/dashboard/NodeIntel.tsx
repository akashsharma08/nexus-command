import { GlassCard } from "../ui/GlassCard.tsx";
import { StatusBadge } from "../ui/StatusBadge.tsx";
import type { PanelId } from "../../lib/preferences.ts";
import { useSystemStore } from "../../store/systemStore.ts";
import type { GlobeNode, TrafficLink } from "../../types/index.ts";

function formatCoord(lat: number, lon: number) {
  const ns = lat >= 0 ? "N" : "S";
  const ew = lon >= 0 ? "E" : "W";
  return `${Math.abs(lat).toFixed(2)}°${ns}  ${Math.abs(lon).toFixed(2)}°${ew}`;
}

function linkBetween(links: TrafficLink[], a: string, b: string) {
  return links.find(
    (link) => (link.fromId === a && link.toId === b) || (link.fromId === b && link.toId === a),
  );
}

function formatPackets(value: number) {
  if (value >= 1000) return `${(value / 1000).toFixed(1)}k`;
  return String(value);
}

export function NodeIntel({ dragId }: { dragId?: PanelId }) {
  const nodes = useSystemStore((state) => state.nodes);
  const links = useSystemStore((state) => state.links);
  const activity = useSystemStore((state) => state.activity);
  const selectedNodeId = useSystemStore((state) => state.selectedNodeId);
  const selectNode = useSystemStore((state) => state.selectNode);
  const node = nodes.find((item) => item.id === selectedNodeId);

  return (
    <GlassCard
      dragId={dragId}
      title="Node intelligence"
      action={node ? <StatusBadge status={node.status} /> : null}
      className="min-h-[420px]"
    >
      {node ? (
        <NodeDetail node={node} nodes={nodes} links={links} activity={activity} onSelect={selectNode} />
      ) : (
        <p className="text-sm text-slate-400">Select a node on the mesh.</p>
      )}
    </GlassCard>
  );
}

interface NodeDetailProps {
  node: GlobeNode;
  nodes: GlobeNode[];
  links: TrafficLink[];
  activity: { id: string; title: string; detail: string; time: string; source: string }[];
  onSelect: (id: string) => void;
}

function NodeDetail({ node, nodes, links, activity, onSelect }: NodeDetailProps) {
  const related = activity.filter((event) => event.source === node.operator || event.detail.includes(node.name)).slice(0, 3);

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h3 className="text-lg text-cyan-50">{node.name}</h3>
        <p className="mt-1 font-mono text-[11px] text-cyan-200/60">
          {node.region} · {node.operator}
        </p>
        <p className="mt-1 font-mono text-[11px] text-slate-500">{formatCoord(node.lat, node.lon)}</p>
      </div>

      <div>
        <div className="mb-1 flex items-center justify-between font-mono text-[11px] text-cyan-100/70">
          <span>Load</span>
          <span>{node.load.toFixed(0)}%</span>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-cyan-400/10">
          <div
            className="h-full rounded-full bg-cyan-300 transition-all duration-700"
            style={{ width: `${node.load}%` }}
          />
        </div>
      </div>

      <dl className="grid grid-cols-2 gap-3">
        <Stat label="Latency" value={node.status === "offline" ? "—" : `${node.latencyMs.toFixed(0)} ms`} />
        <Stat label="Throughput" value={node.status === "offline" ? "—" : `${node.throughput.toFixed(0)} Mbps`} />
        <Stat label="Packets" value={node.status === "offline" ? "—" : `${formatPackets(node.packetsPerSec)}/s`} />
        <Stat label="Uptime" value={node.status === "offline" ? "—" : `${Math.round(node.uptimeHours)} h`} />
      </dl>

      <div>
        <p className="text-[11px] tracking-[0.18em] text-cyan-200/50 uppercase">Services</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {node.services.map((service) => (
            <span key={service} className="rounded-full border border-cyan-300/20 px-2 py-0.5 font-mono text-[11px] text-cyan-100/80">
              {service}
            </span>
          ))}
        </div>
      </div>

      <div>
        <p className="text-[11px] tracking-[0.18em] text-cyan-200/50 uppercase">Peers</p>
        <div className="mt-2 flex flex-col gap-1.5">
          {node.peers.map((peerId) => {
            const peer = nodes.find((item) => item.id === peerId);
            const link = linkBetween(links, node.id, peerId);
            if (!peer) return null;
            return (
              <button
                key={peerId}
                type="button"
                onClick={() => onSelect(peerId)}
                className="flex items-center justify-between rounded-lg border border-white/5 px-2 py-1.5 text-left text-sm text-cyan-50 hover:bg-white/5"
              >
                <span>{peer.name}</span>
                <span className="font-mono text-[11px] text-cyan-200/60">
                  {link && link.status !== "offline" ? `${link.mbps.toFixed(0)} Mbps` : "dark"}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {related.length > 0 ? (
        <div>
          <p className="text-[11px] tracking-[0.18em] text-cyan-200/50 uppercase">Recent</p>
          <ul className="mt-2 flex flex-col gap-2">
            {related.map((event) => (
              <li key={event.id} className="text-xs text-slate-300">
                <span className="mr-2 font-mono text-[10px] text-cyan-200/40">{event.time}</span>
                {event.title}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-white/5 bg-white/[0.03] px-2 py-2">
      <dt className="text-[10px] tracking-[0.16em] text-cyan-200/45 uppercase">{label}</dt>
      <dd className="mt-1 font-mono text-sm text-cyan-50">{value}</dd>
    </div>
  );
}
