import { useEffect, useMemo, useRef, useState } from "react";
import { suggestedPrompts } from "../../ai/prompts.ts";
import { submitPrompt } from "../../ai/streamReply.ts";
import { intelReports } from "../../data/mockData.ts";
import { useSystemStore } from "../../store/systemStore.ts";
import type { SectionId } from "../../types/index.ts";

interface Hit {
  id: string;
  label: string;
  detail: string;
  run: () => void;
}

const sections: { id: SectionId; label: string; detail: string }[] = [
  { id: "overview", label: "Overview", detail: "Command dashboard" },
  { id: "network", label: "Network", detail: "Global topology" },
  { id: "systems", label: "Systems", detail: "Hardware monitoring" },
  { id: "intel", label: "Intel", detail: "Reports and events" },
  { id: "command", label: "Command", detail: "AI terminal" },
];

export function CommandPalette() {
  const open = useSystemStore((state) => state.paletteOpen);
  if (!open) return null;
  return <PaletteDialog />;
}

function PaletteDialog() {
  const nodes = useSystemStore((state) => state.nodes);
  const activity = useSystemStore((state) => state.activity);
  const closeOverlays = useSystemStore((state) => state.closeOverlays);
  const setSection = useSystemStore((state) => state.setSection);
  const selectNode = useSystemStore((state) => state.selectNode);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const folded = query.trim().toLowerCase();
  const hits = useMemo(() => {
    const all: Hit[] = [
      ...sections.map((section) => ({
        id: `section-${section.id}`,
        label: section.label,
        detail: section.detail,
        run: () => setSection(section.id),
      })),
      ...nodes.map((node) => ({
        id: `node-${node.id}`,
        label: node.name,
        detail: `${node.region} · ${node.status}`,
        run: () => {
          selectNode(node.id);
          setSection("network");
        },
      })),
      ...intelReports.map((report) => ({
        id: report.id,
        label: report.title,
        detail: report.summary,
        run: () => {
          selectNode(report.nodeId);
          setSection("intel");
        },
      })),
      ...activity.slice(0, 8).map((event) => ({
        id: event.id,
        label: event.title,
        detail: event.detail,
        run: () => setSection("intel"),
      })),
      ...suggestedPrompts.map((prompt) => ({
        id: `ask-${prompt}`,
        label: prompt,
        detail: "Ask Nexus",
        run: () => {
          setSection("command");
          submitPrompt(prompt);
        },
      })),
    ];
    const matched = folded
      ? all.filter((hit) => `${hit.label} ${hit.detail}`.toLowerCase().includes(folded))
      : all.slice(0, 8);
    return matched.slice(0, 8);
  }, [activity, folded, nodes, selectNode, setSection]);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  if (!open) return null;

  function choose(index: number) {
    const hit = hits[index];
    if (!hit) return;
    hit.run();
    closeOverlays();
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center bg-black/55 px-3 pt-[12vh]" role="presentation" onMouseDown={closeOverlays}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search"
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-[var(--nx-line)] bg-[#070b12] shadow-2xl"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <input
          ref={inputRef}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={(event) => {
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setActive((index) => Math.min(hits.length - 1, index + 1));
            }
            if (event.key === "ArrowUp") {
              event.preventDefault();
              setActive((index) => Math.max(0, index - 1));
            }
            if (event.key === "Enter") {
              event.preventDefault();
              choose(active);
            }
          }}
          placeholder="Search nodes, sections, intel, prompts"
          aria-label="Search the mesh"
          className="w-full bg-transparent px-4 py-3 text-sm text-[var(--nx-ink)] outline-none placeholder:text-slate-500"
        />
        <ul className="max-h-80 overflow-auto border-t border-[var(--nx-line)]">
          {hits.length === 0 ? (
            <li className="px-4 py-6 text-sm text-slate-400">No matches.</li>
          ) : (
            hits.map((hit, index) => (
              <li key={hit.id}>
                <button
                  type="button"
                  onMouseEnter={() => setActive(index)}
                  onClick={() => choose(index)}
                  className={`flex w-full flex-col px-4 py-2.5 text-left ${index === active ? "bg-[var(--nx-accent-soft)]" : ""}`}
                >
                  <span className="text-sm text-[var(--nx-ink)]">{hit.label}</span>
                  <span className="truncate text-xs text-slate-400">{hit.detail}</span>
                </button>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}
