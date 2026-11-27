import type { ReactNode } from "react";
import { clsx } from "clsx";
import { GripVertical } from "lucide-react";
import { motion } from "framer-motion";
import type { PanelId } from "../../lib/preferences.ts";
import { useSystemStore } from "../../store/systemStore.ts";

interface GlassCardProps {
  title?: string;
  action?: ReactNode;
  className?: string;
  dragId?: PanelId;
  children: ReactNode;
}

export function GlassCard({ title, action, className, dragId, children }: GlassCardProps) {
  const nudgePanel = useSystemStore((state) => state.nudgePanel);

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className={clsx(
        "flex h-full flex-col rounded-2xl border border-[var(--nx-line)] bg-[var(--nx-panel)] p-4 shadow-[0_0_40px_rgba(0,245,255,0.05)] backdrop-blur-xl",
        className,
      )}
    >
      {title ? (
        <header className="mb-3 flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2">
            {dragId ? (
              <button
                type="button"
                draggable
                aria-label={`Reorder ${title}`}
                className="cursor-grab text-[var(--nx-accent)]/70 active:cursor-grabbing"
                onDragStart={(event) => {
                  event.dataTransfer.setData("text/plain", dragId);
                  event.dataTransfer.effectAllowed = "move";
                }}
                onKeyDown={(event) => {
                  if (event.key === "ArrowUp") {
                    event.preventDefault();
                    nudgePanel(dragId, -1);
                  }
                  if (event.key === "ArrowDown") {
                    event.preventDefault();
                    nudgePanel(dragId, 1);
                  }
                }}
              >
                <GripVertical size={14} />
              </button>
            ) : null}
            <h2 className="truncate text-xs font-medium tracking-[0.22em] text-[var(--nx-accent)]/80 uppercase">
              {title}
            </h2>
          </div>
          {action}
        </header>
      ) : null}
      <div className="min-h-0 flex-1">{children}</div>
    </motion.section>
  );
}
