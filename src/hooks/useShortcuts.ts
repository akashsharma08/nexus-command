import { useEffect } from "react";
import { useSystemStore } from "../store/systemStore.ts";
import type { SectionId } from "../types/index.ts";

const sections: SectionId[] = ["overview", "network", "systems", "intel", "command"];

function isTyping(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || target.isContentEditable;
}

export function useShortcuts() {
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const meta = event.metaKey || event.ctrlKey;
      if (meta && event.key.toLowerCase() === "k") {
        event.preventDefault();
        useSystemStore.getState().togglePalette();
        return;
      }
      if (event.key === "Escape") {
        const state = useSystemStore.getState();
        if (state.paletteOpen || state.noticesOpen || state.helpOpen || state.navOpen) {
          state.closeOverlays();
        }
        return;
      }
      if (isTyping(event.target) || meta || event.altKey) return;
      if (event.key === "?") {
        useSystemStore.getState().toggleHelp();
        return;
      }
      if (event.key.toLowerCase() === "n") {
        useSystemStore.getState().toggleNotices();
        return;
      }
      const index = Number(event.key) - 1;
      const section = sections[index];
      if (section) useSystemStore.getState().setSection(section);
    }

    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
}
