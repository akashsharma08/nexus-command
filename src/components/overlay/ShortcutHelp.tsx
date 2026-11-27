import { useSystemStore } from "../../store/systemStore.ts";

const rows = [
  ["⌘K / Ctrl+K", "Search"],
  ["1 – 5", "Switch section"],
  ["N", "Notifications"],
  ["?", "Shortcut list"],
  ["Esc", "Close overlays"],
  ["↑ / ↓", "Command history"],
];

export function ShortcutHelp() {
  const open = useSystemStore((state) => state.helpOpen);
  const closeOverlays = useSystemStore((state) => state.closeOverlays);
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 px-4" role="presentation" onMouseDown={closeOverlays}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Keyboard shortcuts"
        className="w-full max-w-sm rounded-2xl border border-[var(--nx-line)] bg-[#070b12] p-4"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <h2 className="text-xs tracking-[0.18em] text-[var(--nx-accent)] uppercase">Shortcuts</h2>
        <dl className="mt-3 space-y-2">
          {rows.map(([key, label]) => (
            <div key={key} className="flex items-center justify-between gap-4 text-sm">
              <dt className="font-mono text-[var(--nx-accent)]">{key}</dt>
              <dd className="text-slate-300">{label}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}
