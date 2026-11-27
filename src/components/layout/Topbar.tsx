import { Bell, Menu, Search } from "lucide-react";
import { meshStatus, useSystemStore } from "../../store/systemStore.ts";
import { LiveClock } from "../ui/LiveClock.tsx";
import { StatusBadge } from "../ui/StatusBadge.tsx";

const shortcutLabel = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘K" : "Ctrl+K";

export function Topbar() {
  const section = useSystemStore((state) => state.section);
  const nodes = useSystemStore((state) => state.nodes);
  const notices = useSystemStore((state) => state.notices);
  const togglePalette = useSystemStore((state) => state.togglePalette);
  const toggleNotices = useSystemStore((state) => state.toggleNotices);
  const setNavOpen = useSystemStore((state) => state.setNavOpen);
  const online = nodes.filter((node) => node.status !== "offline").length;
  const unread = notices.filter((notice) => !notice.read).length;

  return (
    <header className="flex h-14 items-center gap-2 border-b border-[var(--nx-line)] px-3 md:h-16 md:gap-3 md:px-6">
      <button
        type="button"
        className="rounded-full border border-[var(--nx-line)] p-2 text-[var(--nx-ink)] md:hidden"
        aria-label="Open menu"
        onClick={() => setNavOpen(true)}
      >
        <Menu size={16} />
      </button>
      <div className="min-w-0">
        <p className="text-[10px] tracking-[0.28em] text-[var(--nx-accent)]/60 uppercase">Sector</p>
        <h2 className="truncate text-sm text-[var(--nx-ink)] capitalize">{section}</h2>
      </div>
      <div className="ml-auto flex items-center gap-2 md:gap-3">
        <div className="hidden lg:block">
          <LiveClock />
        </div>
        <span className="hidden font-mono text-[11px] text-slate-400 xl:inline">
          {online}/{nodes.length} up
        </span>
        <button
          type="button"
          onClick={() => togglePalette()}
          className="hidden items-center gap-2 rounded-full border border-[var(--nx-line)] bg-white/5 px-3 py-1.5 text-sm text-slate-400 md:flex"
        >
          <Search size={14} />
          Search
          <kbd className="font-mono text-[10px] text-[var(--nx-accent)]/80">{shortcutLabel}</kbd>
        </button>
        <button
          type="button"
          onClick={() => togglePalette()}
          className="rounded-full border border-[var(--nx-line)] p-2 text-[var(--nx-ink)] md:hidden"
          aria-label="Search"
        >
          <Search size={16} />
        </button>
        <span className="hidden sm:inline-flex">
          <StatusBadge status={meshStatus(nodes)} />
        </span>
        <button
          type="button"
          className="relative rounded-full border border-[var(--nx-line)] p-2 text-[var(--nx-ink)]"
          aria-label={unread > 0 ? `Notifications, ${unread} unread` : "Notifications"}
          onClick={() => toggleNotices()}
        >
          <Bell size={16} />
          {unread > 0 ? (
            <span className="absolute -top-1 -right-1 grid min-w-4 place-items-center rounded-full bg-rose-400 px-1 text-[10px] text-[#1a0a0d]">
              {unread > 9 ? "9+" : unread}
            </span>
          ) : null}
        </button>
      </div>
    </header>
  );
}
