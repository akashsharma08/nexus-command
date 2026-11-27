import { AnimatePresence, motion } from "framer-motion";
import { GlassCard } from "../ui/GlassCard.tsx";
import { StatusBadge } from "../ui/StatusBadge.tsx";
import type { PanelId } from "../../lib/preferences.ts";
import { useSystemStore } from "../../store/systemStore.ts";

interface ActivityFeedProps {
  limit?: number;
  dragId?: PanelId;
}

export function ActivityFeed({ limit, dragId }: ActivityFeedProps) {
  const activity = useSystemStore((state) => state.activity);
  const events = limit ? activity.slice(0, limit) : activity;

  return (
    <GlassCard dragId={dragId} title="Activity">
      <ul className="flex flex-col gap-3">
        <AnimatePresence initial={false}>
          {events.map((event) => (
            <motion.li
              key={event.id}
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.25 }}
              className="flex items-start justify-between gap-4 border-b border-white/5 pb-3 last:border-0 last:pb-0"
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
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </GlassCard>
  );
}
