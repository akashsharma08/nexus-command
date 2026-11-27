import { create } from "zustand";
import {
  activityFeed,
  commandLog,
  globeNodes,
  hardwareHistory,
  meshLinks,
  metricHistory,
  systemMetrics,
} from "../data/mockData.ts";
import { loadPanels, loadTheme, savePanels, saveTheme } from "../lib/preferences.ts";
import type { PanelId, ThemeId } from "../lib/preferences.ts";
import type {
  ActivityEvent,
  CommandMessage,
  GlobeNode,
  HardwareSample,
  Metric,
  MetricSample,
  Notice,
  SectionId,
  SystemStatus,
  TrafficLink,
} from "../types/index.ts";

interface SystemState {
  section: SectionId;
  metrics: Metric[];
  history: MetricSample[];
  activity: ActivityEvent[];
  nodes: GlobeNode[];
  links: TrafficLink[];
  hardwareHistory: Record<string, HardwareSample[]>;
  selectedNodeId: string | null;
  messages: CommandMessage[];
  commandHistory: string[];
  aiBusy: boolean;
  notices: Notice[];
  theme: ThemeId;
  panelOrder: PanelId[];
  paletteOpen: boolean;
  noticesOpen: boolean;
  helpOpen: boolean;
  navOpen: boolean;
  setSection: (section: SectionId) => void;
  setMetrics: (metrics: Metric[], sample: MetricSample) => void;
  applyTelemetry: (nodes: GlobeNode[], links: TrafficLink[]) => void;
  pushActivity: (event: ActivityEvent) => void;
  selectNode: (id: string) => void;
  beginExchange: (text: string, selectedNodeId?: string) => string;
  appendToken: (id: string, chunk: string) => void;
  finishExchange: (id: string) => void;
  failExchange: (id: string, error: string) => void;
  setTheme: (theme: ThemeId) => void;
  movePanel: (from: PanelId, to: PanelId) => void;
  nudgePanel: (id: PanelId, direction: -1 | 1) => void;
  togglePalette: () => void;
  toggleNotices: () => void;
  toggleHelp: () => void;
  setNavOpen: (open: boolean) => void;
  closeOverlays: () => void;
  markNotice: (id: string) => void;
  markAllRead: () => void;
}

export function meshStatus(nodes: GlobeNode[]): SystemStatus {
  if (nodes.some((node) => node.status === "alert")) return "alert";
  if (nodes.some((node) => node.status === "offline" || node.status === "degraded")) return "degraded";
  return "online";
}

function clock() {
  return new Date().toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

function toNotice(event: ActivityEvent): Notice {
  return {
    id: event.id,
    title: event.title,
    detail: event.detail,
    time: event.time,
    status: event.status,
    source: event.source,
    read: false,
  };
}

function reorder(order: PanelId[], from: PanelId, to: PanelId) {
  if (from === to) return order;
  const next = [...order];
  const fromIndex = next.indexOf(from);
  const toIndex = next.indexOf(to);
  if (fromIndex < 0 || toIndex < 0) return order;
  next.splice(fromIndex, 1);
  next.splice(toIndex, 0, from);
  return next;
}

export const useSystemStore = create<SystemState>((set) => ({
  section: "overview",
  metrics: systemMetrics,
  history: metricHistory,
  activity: activityFeed,
  nodes: globeNodes,
  links: meshLinks,
  hardwareHistory,
  selectedNodeId: globeNodes[0]?.id ?? null,
  messages: commandLog,
  commandHistory: [],
  aiBusy: false,
  notices: activityFeed.filter((event) => event.status !== "online").map(toNotice),
  theme: loadTheme(),
  panelOrder: loadPanels(),
  paletteOpen: false,
  noticesOpen: false,
  helpOpen: false,
  navOpen: false,
  setSection: (section) => set({ section, navOpen: false }),
  setMetrics: (metrics, sample) =>
    set((state) => ({
      metrics,
      history: [...state.history.slice(-23), sample],
    })),
  applyTelemetry: (nodes, links) =>
    set((state) => ({
      nodes,
      links,
      hardwareHistory: recordHardware(state.hardwareHistory, nodes),
    })),
  pushActivity: (event) =>
    set((state) => ({
      activity: [event, ...state.activity].slice(0, 30),
      notices:
        event.status === "online" ? state.notices : [toNotice(event), ...state.notices].slice(0, 20),
    })),
  selectNode: (selectedNodeId) => set({ selectedNodeId }),
  beginExchange: (text, selectedNodeId) => {
    const time = clock();
    const nexusId = crypto.randomUUID();
    const operator: CommandMessage = { id: crypto.randomUUID(), role: "operator", text, time, status: "done" };
    const nexus: CommandMessage = { id: nexusId, role: "nexus", text: "", time, status: "streaming" };
    set((state) => ({
      messages: [...state.messages, operator, nexus].slice(-40),
      commandHistory: [...state.commandHistory.filter((item) => item !== text), text].slice(-30),
      aiBusy: true,
      selectedNodeId: selectedNodeId ?? state.selectedNodeId,
    }));
    return nexusId;
  },
  appendToken: (id, chunk) =>
    set((state) => ({
      messages: state.messages.map((message) =>
        message.id === id ? { ...message, text: message.text + chunk } : message,
      ),
    })),
  finishExchange: (id) =>
    set((state) => ({
      aiBusy: false,
      messages: state.messages.map((message) =>
        message.id === id ? { ...message, status: "done", error: undefined } : message,
      ),
    })),
  failExchange: (id, error) =>
    set((state) => ({
      aiBusy: false,
      messages: state.messages.map((message) =>
        message.id === id ? { ...message, status: "error", error } : message,
      ),
    })),
  setTheme: (theme) => {
    saveTheme(theme);
    set({ theme });
  },
  movePanel: (from, to) =>
    set((state) => {
      const panelOrder = reorder(state.panelOrder, from, to);
      savePanels(panelOrder);
      return { panelOrder };
    }),
  nudgePanel: (id, direction) =>
    set((state) => {
      const index = state.panelOrder.indexOf(id);
      const next = index + direction;
      const target = state.panelOrder[next];
      if (!target) return state;
      const panelOrder = reorder(state.panelOrder, id, target);
      savePanels(panelOrder);
      return { panelOrder };
    }),
  togglePalette: () =>
    set((state) => ({
      paletteOpen: !state.paletteOpen,
      noticesOpen: false,
      helpOpen: false,
    })),
  toggleNotices: () =>
    set((state) => ({
      noticesOpen: !state.noticesOpen,
      paletteOpen: false,
      helpOpen: false,
    })),
  toggleHelp: () =>
    set((state) => ({
      helpOpen: !state.helpOpen,
      paletteOpen: false,
      noticesOpen: false,
    })),
  setNavOpen: (navOpen) => set({ navOpen }),
  closeOverlays: () => set({ paletteOpen: false, noticesOpen: false, helpOpen: false, navOpen: false }),
  markNotice: (id) =>
    set((state) => ({
      notices: state.notices.map((notice) => (notice.id === id ? { ...notice, read: true } : notice)),
    })),
  markAllRead: () =>
    set((state) => ({
      notices: state.notices.map((notice) => ({ ...notice, read: true })),
    })),
}));

function recordHardware(history: Record<string, HardwareSample[]>, nodes: GlobeNode[]) {
  const time = clock();
  const next = { ...history };
  for (const node of nodes) {
    const sample: HardwareSample = {
      time,
      cpu: node.hardware.cpu,
      memory: node.hardware.memory,
      disk: node.hardware.disk,
      temperature: node.hardware.temperature,
    };
    next[node.id] = [...(history[node.id] ?? []), sample].slice(-24);
  }
  return next;
}
