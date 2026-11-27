import { useState } from "react";
import { clsx } from "clsx";
import { intelReports } from "../../data/mockData.ts";
import { GlassCard } from "../ui/GlassCard.tsx";
import { StatusBadge } from "../ui/StatusBadge.tsx";
import { useSystemStore } from "../../store/systemStore.ts";
import type { SystemStatus } from "../../types/index.ts";

const filters: { id: "all" | SystemStatus; label: string }[] = [
  { id: "all", label: "All" },
  { id: "alert", label: "Alert" },
  { id: "degraded", label: "Degraded" },
  { id: "offline", label: "Offline" },
  { id: "online", label: "Online" },
];

export function IntelView() {
  const activity = useSystemStore((state) => state.activity);
  const nodes = useSystemStore((state) => state.nodes);
  const selectNode = useSystemStore((state) => state.selectNode);
  const [filter, setFilter] = useState<(typeof filters)[number]["id"]>("all");
  const [reportId, setReportId] = useState(intelReports[0]?.id ?? "");
  const events = filter === "all" ? activity : activity.filter((event) => event.status === filter);
  const activeReport = intelReports.find((report) => report.id === reportId) ?? intelReports[0];

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
      <div className="flex flex-col gap-4 xl:col-span-5">
        {intelReports.map((report) => {
          const node = nodes.find((item) => item.id === report.nodeId);
          const active = report.id === activeReport?.id;
          return (
            <button
              key={report.id}
              type="button"
              onClick={() => {
                setReportId(report.id);
                selectNode(report.nodeId);
              }}
              className={clsx(
                "rounded-2xl border bg-[#071018]/80 p-4 text-left",
                active ? "border-cyan-300/50" : "border-cyan-300/15 hover:border-cyan-300/30",
              )}
            >
              <div className="mb-2 flex items-center justify-between gap-3">
                <p className="text-sm text-cyan-50">{report.title}</p>
                <StatusBadge status={report.priority} />
              </div>
              <p className="text-xs leading-5 text-slate-400">{report.summary}</p>
              <p className="mt-2 font-mono text-[11px] text-cyan-200/40">
                {node?.name ?? report.nodeId} · {report.time}
              </p>
            </button>
          );
        })}
      </div>
      <div className="xl:col-span-7">
        <GlassCard
          title="Event log"
          action={
            <div className="flex flex-wrap justify-end gap-1">
              {filters.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setFilter(item.id)}
                  className={clsx(
                    "rounded-full px-2 py-0.5 text-[11px] tracking-wider uppercase",
                    filter === item.id ? "bg-cyan-400/20 text-cyan-100" : "text-slate-400 hover:text-cyan-50",
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
          }
        >
          {events.length === 0 ? (
            <p className="text-sm text-slate-400">No {filter} events in the current log.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {events.map((event) => {
                const node = nodes.find(
                  (item) => item.operator === event.source || event.detail.includes(item.name),
                );
                return (
                  <li key={event.id} className="border-b border-white/5 pb-3 last:border-0 last:pb-0">
                    <button
                      type="button"
                      onClick={() => {
                        if (node) selectNode(node.id);
                      }}
                      className="flex w-full items-start justify-between gap-4 text-left"
                    >
                      <div>
                        <p className="text-sm text-cyan-50">{event.title}</p>
                        <p className="mt-1 text-xs text-slate-400">{event.detail}</p>
                        <p className="mt-1 font-mono text-[11px] text-cyan-200/40">{event.source}</p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-2">
                        <StatusBadge status={event.status} />
                        <span className="font-mono text-[11px] text-slate-500">{event.time}</span>
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </GlassCard>
      </div>
    </div>
  );
}
