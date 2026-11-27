import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import { GlassCard } from "../ui/GlassCard.tsx";
import { MetricCard } from "../ui/MetricCard.tsx";
import { useSystemMetrics } from "../../hooks/useSystemMetrics.ts";
import type { PanelId } from "../../lib/preferences.ts";

export function SystemMetrics({ dragId }: { dragId?: PanelId }) {
  const { metrics, history } = useSystemMetrics();

  return (
    <GlassCard dragId={dragId} title="System metrics">
      <div className="grid grid-cols-2 gap-3">
        {metrics.map((metric) => (
          <MetricCard key={metric.id} metric={metric} />
        ))}
      </div>
      <div className="mt-4 h-36">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={history}>
            <XAxis dataKey="time" hide />
            <Tooltip
              contentStyle={{
                background: "#071018",
                border: "1px solid rgba(103,232,249,0.2)",
                borderRadius: 12,
                fontSize: 12,
              }}
            />
            <Area type="monotone" dataKey="cpu" stroke="#22d3ee" fill="#22d3ee" fillOpacity={0.15} strokeWidth={1.5} />
            <Area type="monotone" dataKey="memory" stroke="#a78bfa" fill="#a78bfa" fillOpacity={0.08} strokeWidth={1.5} />
            <Area type="monotone" dataKey="network" stroke="#34d399" fill="#34d399" fillOpacity={0.08} strokeWidth={1.5} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </GlassCard>
  );
}
