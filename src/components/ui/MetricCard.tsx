import { clsx } from "clsx";
import type { Metric } from "../../types/index.ts";
import { StatusBadge } from "./StatusBadge.tsx";

interface MetricCardProps {
  metric: Metric;
}

export function MetricCard({ metric }: MetricCardProps) {
  const rising = metric.change >= 0;

  return (
    <article className="rounded-xl border border-cyan-400/15 bg-cyan-400/5 px-3 py-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] tracking-widest text-cyan-100/60 uppercase">{metric.label}</p>
        <StatusBadge status={metric.status} />
      </div>
      <p className="mt-2 font-mono text-2xl text-cyan-50">
        {metric.value}
        <span className="ml-1 text-sm text-cyan-100/50">{metric.unit}</span>
      </p>
      <p className={clsx("mt-1 font-mono text-xs", rising ? "text-cyan-300" : "text-rose-300")}>
        {rising ? "+" : ""}
        {metric.change.toFixed(1)} {metric.unit}
      </p>
    </article>
  );
}
