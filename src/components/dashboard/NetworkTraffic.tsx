import { GlassCard } from "../ui/GlassCard.tsx";
import { StatusBadge } from "../ui/StatusBadge.tsx";
import type { PanelId } from "../../lib/preferences.ts";
import { useSystemStore } from "../../store/systemStore.ts";
import type { SystemStatus } from "../../types/index.ts";

const barTone: Record<SystemStatus, string> = {
  online: "bg-cyan-300",
  degraded: "bg-amber-300",
  offline: "bg-slate-500",
  alert: "bg-rose-300",
};

export function NetworkTraffic({ dragId }: { dragId?: PanelId }) {
  const links = useSystemStore((state) => state.links);
  const nodes = useSystemStore((state) => state.nodes);
  const total = links.reduce((sum, link) => sum + link.mbps, 0);
  const nameFor = (id: string) => nodes.find((node) => node.id === id)?.name ?? id;

  return (
    <GlassCard
      dragId={dragId}
      title="Network traffic"
      action={<span className="font-mono text-[11px] text-cyan-200/70">{total.toFixed(0)} Mbps</span>}
    >
      <ul className="flex flex-col gap-3">
        {links.map((link) => {
          const width = Math.max(link.status === "offline" ? 0 : 4, Math.min(100, (link.mbps / 1400) * 100));
          return (
            <li key={link.id}>
              <div className="mb-1 flex items-center justify-between gap-3">
                <p className="text-sm text-cyan-50">
                  {nameFor(link.fromId)}
                  <span className="mx-1.5 text-cyan-200/40">→</span>
                  {nameFor(link.toId)}
                </p>
                <StatusBadge status={link.status} />
              </div>
              <div className="h-1 overflow-hidden rounded-full bg-white/5">
                <div
                  className={`h-full rounded-full transition-all duration-700 ${barTone[link.status]}`}
                  style={{ width: `${width}%` }}
                />
              </div>
              <p className="mt-1 font-mono text-[11px] text-slate-500">
                {link.mbps.toFixed(0)} Mbps · {link.packets.toLocaleString()} pkt
              </p>
            </li>
          );
        })}
      </ul>
    </GlassCard>
  );
}
