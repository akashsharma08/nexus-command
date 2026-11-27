import { Activity, Cpu, Globe2, Radar, Terminal, X } from "lucide-react";
import { clsx } from "clsx";
import { themeIds } from "../../lib/preferences.ts";
import { useSystemStore } from "../../store/systemStore.ts";
import type { SectionId } from "../../types/index.ts";
import { StatusDot } from "../ui/StatusBadge.tsx";

const items: { id: SectionId; label: string; icon: typeof Radar }[] = [
  { id: "overview", label: "Overview", icon: Radar },
  { id: "network", label: "Network", icon: Globe2 },
  { id: "systems", label: "Systems", icon: Cpu },
  { id: "intel", label: "Intel", icon: Activity },
  { id: "command", label: "Command", icon: Terminal },
];

export function Sidebar() {
  const section = useSystemStore((state) => state.section);
  const setSection = useSystemStore((state) => state.setSection);
  const nodes = useSystemStore((state) => state.nodes);
  const selectedNodeId = useSystemStore((state) => state.selectedNodeId);
  const selectNode = useSystemStore((state) => state.selectNode);
  const navOpen = useSystemStore((state) => state.navOpen);
  const setNavOpen = useSystemStore((state) => state.setNavOpen);
  const theme = useSystemStore((state) => state.theme);
  const setTheme = useSystemStore((state) => state.setTheme);

  return (
    <aside
      className={clsx(
        "z-50 w-60 shrink-0 flex-col border-r border-[var(--nx-line)] bg-[#060b12]/95 px-4 py-5 md:static md:z-auto md:flex",
        navOpen ? "fixed inset-y-0 left-0 flex" : "hidden",
      )}
    >
      <div className="mb-8 flex items-start justify-between px-2">
        <div>
          <p className="text-[10px] tracking-[0.35em] text-[var(--nx-accent)]/70 uppercase">Nexus</p>
          <h1 className="mt-1 text-lg font-semibold text-[var(--nx-ink)]">Command</h1>
        </div>
        <button
          type="button"
          className="rounded-full border border-[var(--nx-line)] p-1.5 text-[var(--nx-ink)] md:hidden"
          aria-label="Close menu"
          onClick={() => setNavOpen(false)}
        >
          <X size={14} />
        </button>
      </div>
      <nav className="flex flex-1 flex-col gap-1">
        {items.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;

          return (
            <button
              key={item.id}
              type="button"
              aria-current={active ? "page" : undefined}
              onClick={() => setSection(item.id)}
              className={clsx(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition",
                active
                  ? "bg-[var(--nx-accent-soft)] text-[var(--nx-ink)]"
                  : "text-slate-400 hover:bg-white/5 hover:text-[var(--nx-ink)]",
              )}
            >
              <Icon size={16} />
              {item.label}
            </button>
          );
        })}
      </nav>
      <div className="px-2">
        <div className="mb-2 flex flex-wrap gap-1.5">
          {nodes.map((node) => (
            <button
              key={node.id}
              type="button"
              title={node.name}
              aria-label={node.name}
              onClick={() => selectNode(node.id)}
              className={clsx(
                "rounded-full p-1.5",
                selectedNodeId === node.id ? "bg-[var(--nx-accent-soft)]" : "hover:bg-white/5",
              )}
            >
              <StatusDot status={node.status} />
            </button>
          ))}
        </div>
        <p className="text-[11px] text-slate-500">Node mesh · live</p>
        <div className="mt-3 flex gap-1.5" role="group" aria-label="Theme">
          {themeIds.map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={theme === id}
              onClick={() => setTheme(id)}
              className={clsx(
                "rounded-full border px-2 py-1 text-[10px] tracking-wider uppercase",
                theme === id
                  ? "border-[var(--nx-accent)] text-[var(--nx-accent)]"
                  : "border-white/10 text-slate-500",
              )}
            >
              {id}
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
}
