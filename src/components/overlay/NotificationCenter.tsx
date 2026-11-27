import { useSystemStore } from "../../store/systemStore.ts";
import { StatusBadge } from "../ui/StatusBadge.tsx";

export function NotificationCenter() {
  const open = useSystemStore((state) => state.noticesOpen);
  const notices = useSystemStore((state) => state.notices);
  const nodes = useSystemStore((state) => state.nodes);
  const closeOverlays = useSystemStore((state) => state.closeOverlays);
  const markNotice = useSystemStore((state) => state.markNotice);
  const markAllRead = useSystemStore((state) => state.markAllRead);
  const setSection = useSystemStore((state) => state.setSection);
  const selectNode = useSystemStore((state) => state.selectNode);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[70]" role="presentation" onMouseDown={closeOverlays}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Notifications"
        className="absolute top-16 right-3 w-[min(24rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border border-[var(--nx-line)] bg-[#070b12] shadow-2xl md:right-6"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="flex items-center justify-between border-b border-[var(--nx-line)] px-4 py-3">
          <h2 className="text-xs tracking-[0.18em] text-[var(--nx-accent)] uppercase">Notifications</h2>
          <button type="button" onClick={() => markAllRead()} className="text-[11px] text-slate-400 hover:text-[var(--nx-ink)]">
            Mark all read
          </button>
        </header>
        {notices.length === 0 ? (
          <p className="px-4 py-6 text-sm text-slate-400">No alerts.</p>
        ) : (
          <ul className="max-h-96 overflow-auto">
            {notices.map((notice) => (
              <li key={notice.id} className="border-b border-white/5 last:border-0">
                <button
                  type="button"
                  onClick={() => {
                    markNotice(notice.id);
                    const node = nodes.find(
                      (item) => item.operator === notice.source || notice.detail.includes(item.name),
                    );
                    if (node) selectNode(node.id);
                    setSection("intel");
                    closeOverlays();
                  }}
                  className="flex w-full items-start justify-between gap-3 px-4 py-3 text-left hover:bg-white/5"
                >
                  <span>
                    <span className="flex items-center gap-2">
                      {!notice.read ? <span className="size-1.5 rounded-full bg-[var(--nx-accent)]" /> : null}
                      <span className="text-sm text-[var(--nx-ink)]">{notice.title}</span>
                    </span>
                    <span className="mt-1 block text-xs text-slate-400">{notice.detail}</span>
                  </span>
                  <span className="flex shrink-0 flex-col items-end gap-1">
                    <StatusBadge status={notice.status} />
                    <span className="font-mono text-[10px] text-slate-500">{notice.time}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
