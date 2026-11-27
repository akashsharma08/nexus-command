import { GlobeView } from "../dashboard/GlobeView.tsx";
import { NetworkTraffic } from "../dashboard/NetworkTraffic.tsx";
import { GlassCard } from "../ui/GlassCard.tsx";
import { StatusBadge } from "../ui/StatusBadge.tsx";
import { useSystemStore } from "../../store/systemStore.ts";
import { clsx } from "clsx";

export function NetworkView() {
  const nodes = useSystemStore((state) => state.nodes);
  const links = useSystemStore((state) => state.links);
  const selectedNodeId = useSystemStore((state) => state.selectedNodeId);
  const selectNode = useSystemStore((state) => state.selectNode);
  const liveLinks = links.filter((link) => link.status !== "offline").length;
  const nameFor = (id: string) => nodes.find((node) => node.id === id)?.name ?? id;

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
      <div className="xl:col-span-8">
        <GlobeView />
      </div>
      <div className="xl:col-span-4">
        <NetworkTraffic />
      </div>
      <div className="xl:col-span-12">
        <GlassCard
          title="Topology"
          action={
            <span className="font-mono text-[11px] text-cyan-200/70">
              {nodes.length} nodes · {liveLinks}/{links.length} links live
            </span>
          }
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="text-[11px] tracking-[0.16em] text-cyan-200/50 uppercase">
                <tr>
                  <th className="pb-2 font-medium">Node</th>
                  <th className="pb-2 font-medium">Region</th>
                  <th className="pb-2 font-medium">Status</th>
                  <th className="pb-2 font-medium">Latency</th>
                  <th className="pb-2 font-medium">Throughput</th>
                  <th className="pb-2 font-medium">Peers</th>
                </tr>
              </thead>
              <tbody>
                {nodes.map((node) => (
                  <tr
                    key={node.id}
                    onClick={() => selectNode(node.id)}
                    className={clsx(
                      "cursor-pointer border-t border-white/5",
                      selectedNodeId === node.id ? "bg-cyan-400/10" : "hover:bg-white/5",
                    )}
                  >
                    <td className="py-2 pr-3 text-cyan-50">{node.name}</td>
                    <td className="py-2 pr-3 font-mono text-xs text-cyan-200/70">{node.region}</td>
                    <td className="py-2 pr-3">
                      <StatusBadge status={node.status} />
                    </td>
                    <td className="py-2 pr-3 font-mono text-xs text-slate-300">
                      {node.status === "offline" ? "—" : `${node.latencyMs.toFixed(0)} ms`}
                    </td>
                    <td className="py-2 pr-3 font-mono text-xs text-slate-300">
                      {node.status === "offline" ? "—" : `${node.throughput.toFixed(0)} Mbps`}
                    </td>
                    <td className="py-2 font-mono text-xs text-slate-400">
                      {node.peers.map((peerId) => nameFor(peerId)).join(" · ")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
