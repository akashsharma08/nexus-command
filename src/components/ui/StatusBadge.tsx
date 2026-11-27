import { clsx } from "clsx";
import type { SystemStatus } from "../../types/index.ts";

const tones: Record<SystemStatus, string> = {
  online: "border-cyan-400/40 bg-cyan-400/15 text-cyan-300",
  degraded: "border-amber-400/40 bg-amber-400/15 text-amber-300",
  offline: "border-slate-400/40 bg-slate-400/15 text-slate-300",
  alert: "border-rose-400/40 bg-rose-400/15 text-rose-300",
};

const dotTones: Record<SystemStatus, string> = {
  online: "bg-cyan-300",
  degraded: "bg-amber-300",
  offline: "bg-slate-400",
  alert: "bg-rose-300",
};

const rings: Record<SystemStatus, string> = {
  online: "nexus-ping",
  degraded: "nexus-ping-slow",
  offline: "",
  alert: "nexus-ping-fast",
};

interface StatusDotProps {
  status: SystemStatus;
  className?: string;
}

export function StatusDot({ status, className }: StatusDotProps) {
  return (
    <span className={clsx("relative inline-flex size-2 shrink-0", className)}>
      {rings[status] ? (
        <span className={clsx("absolute inset-0 rounded-full", dotTones[status], rings[status])} />
      ) : null}
      <span className={clsx("relative size-2 rounded-full", dotTones[status])} />
    </span>
  );
}

interface StatusBadgeProps {
  status: SystemStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] tracking-wider uppercase",
        tones[status],
      )}
    >
      <StatusDot status={status} />
      {status}
    </span>
  );
}
