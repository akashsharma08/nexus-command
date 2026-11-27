export type ThemeId = "cyan" | "amber" | "violet";

export type PanelId = "globe" | "intel" | "traffic" | "metrics" | "activity" | "command";

export const themeIds: ThemeId[] = ["cyan", "amber", "violet"];

export const defaultPanels: PanelId[] = ["globe", "intel", "traffic", "metrics", "activity", "command"];

const themeKey = "nexus-theme";
const panelKey = "nexus-panels";

export function loadTheme(): ThemeId {
  try {
    const value = localStorage.getItem(themeKey);
    if (value === "cyan" || value === "amber" || value === "violet") return value;
  } catch {
    return "cyan";
  }
  return "cyan";
}

export function saveTheme(theme: ThemeId) {
  try {
    localStorage.setItem(themeKey, theme);
  } catch {
    return;
  }
}

export function loadPanels(): PanelId[] {
  try {
    const raw = localStorage.getItem(panelKey);
    if (!raw) return defaultPanels;
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return defaultPanels;
    const ids = parsed.filter((id): id is PanelId => defaultPanels.includes(id as PanelId));
    if (ids.length !== defaultPanels.length || new Set(ids).size !== defaultPanels.length) return defaultPanels;
    return ids;
  } catch {
    return defaultPanels;
  }
}

export function savePanels(order: PanelId[]) {
  try {
    localStorage.setItem(panelKey, JSON.stringify(order));
  } catch {
    return;
  }
}
