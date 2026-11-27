import { clsx } from "clsx";
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import { GlassCard } from "../ui/GlassCard.tsx";
import { StatusBadge } from "../ui/StatusBadge.tsx";
import { useSystemStore } from "../../store/systemStore.ts";
import type { Hardware } from "../../types/index.ts";

const meters: { key: keyof Hardware; label: string; unit: string; max: number }[] = [
  { key: "cpu", label: "CPU", unit: "%", max: 100 },
  { key: "memory", label: "Memory", unit: "%", max: 100 },
  { key: "disk", label: "Disk", unit: "%", max: 100 },
  { key: "nic", label: "NIC", unit: "%", max: 100 },
  { key: "temperature", label: "Temp", unit: "°C", max: 90 },
];

export function SystemsView() {
  const nodes = useSystemStore((state) => state.nodes);
  const history = useSystemStore((state) => state.hardwareHistory);
  const selectedNodeId = useSystemStore((state) => state.selectedNodeId);
  const selectNode = useSystemStore((state) => state.selectNode);
  const selected = nodes.find((node) => node.id === selectedNodeId) ?? nodes[0];
  const samples = selected ? history[selected.id] ?? [] : [];

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {nodes.map((node) => {
          const active = node.id === selected?.id;
          return (
            <button
              key={node.id}
              type="button"
              onClick={() => selectNode(node.id)}
              className={clsx(
                "rounded-2xl border bg-[#071018]/80 p-4 text-left",
                active ? "border-cyan-300/50" : "border-cyan-300/15 hover:border-cyan-300/30",
              )}
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <div>
                  <p className="text-sm text-cyan-50">{node.name}</p>
                  <p className="font-mono text-[11px] text-cyan-200/50">{node.operator}</p>
                </div>
                <StatusBadge status={node.status} />
              </div>
              <div className="flex flex-col gap-2">
                {meters.map((meter) => (
                  <Meter
                    key={meter.key}
                    label={meter.label}
                    value={node.hardware[meter.key]}
                    unit={meter.unit}
                    max={meter.max}
                  />
                ))}
              </div>
            </button>
          );
        })}
      </div>

      {selected ? (
        <GlassCard title={`${selected.name} hardware`} action={<StatusBadge status={selected.status} />}>
          <div className="mb-4 flex flex-wrap gap-2">
            {selected.services.map((service) => (
              <span key={service} className="rounded-full border border-cyan-300/20 px-2 py-0.5 font-mono text-[11px] text-cyan-100/80">
                {service}
              </span>
            ))}
          </div>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={samples}>
                <XAxis dataKey="time" hide />
                <Tooltip
                  contentStyle={{
                    background: "#071018",
                    border: "1px solid rgba(103,232,249,0.2)",
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                />
                <Area type="monotone" dataKey="cpu" stroke="#22d3ee" fill="#22d3ee" fillOpacity={0.12} strokeWidth={1.5} />
                <Area type="monotone" dataKey="memory" stroke="#a78bfa" fill="#a78bfa" fillOpacity={0.08} strokeWidth={1.5} />
                <Area type="monotone" dataKey="disk" stroke="#34d399" fill="#34d399" fillOpacity={0.08} strokeWidth={1.5} />
                <Area type="monotone" dataKey="temperature" stroke="#fbbf24" fill="#fbbf24" fillOpacity={0.08} strokeWidth={1.5} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>
      ) : null}
    </div>
  );
}

function Meter({ label, value, unit, max }: { label: string; value: number; unit: string; max: number }) {
  const width = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div>
      <div className="mb-1 flex items-center justify-between font-mono text-[11px] text-cyan-100/70">
        <span>{label}</span>
        <span>
          {value.toFixed(0)}
          {unit}
        </span>
      </div>
      <div className="h-1 overflow-hidden rounded-full bg-white/5">
        <div className="h-full rounded-full bg-cyan-300 transition-all duration-700" style={{ width: `${width}%` }} />
      </div>
    </div>
  );
}
