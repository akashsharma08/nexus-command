import { useEffect } from "react";
import { useSystemStore } from "../store/systemStore.ts";
import type { ActivityEvent, GlobeNode, SystemStatus, TrafficLink } from "../types/index.ts";

const QUARANTINED_NODE = "sao";

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function round1(value: number) {
  return Number(value.toFixed(1));
}

function clock() {
  return new Date().toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

function statusFor(load: number, latencyMs: number): SystemStatus {
  if (load > 88 || latencyMs > 140) return "alert";
  if (load > 74 || latencyMs > 90) return "degraded";
  return "online";
}

function nextNodes(nodes: GlobeNode[]): GlobeNode[] {
  return nodes.map((node) => {
    if (node.id === QUARANTINED_NODE) return node;

    const load = clamp(node.load + (Math.random() - 0.5) * 6, 12, 97);
    const latencyMs = clamp(node.latencyMs + (Math.random() - 0.5) * 8, 8, 180);
    const throughput = clamp(node.throughput + (Math.random() - 0.48) * 48, 40, 1200);
    const packetsPerSec = Math.round(clamp(node.packetsPerSec + (Math.random() - 0.5) * 500, 400, 20000));

    return {
      ...node,
      load: round1(load),
      latencyMs: round1(latencyMs),
      throughput: round1(throughput),
      packetsPerSec,
      status: statusFor(load, latencyMs),
      hardware: {
        cpu: round1(load),
        memory: round1(clamp(node.hardware.memory + (Math.random() - 0.48) * 3, 18, 96)),
        disk: round1(clamp(node.hardware.disk + (Math.random() - 0.5) * 0.6, 12, 94)),
        temperature: round1(clamp(node.hardware.temperature + (load - 50) * 0.015 + (Math.random() - 0.5), 31, 88)),
        nic: round1(clamp((throughput / 1200) * 100, 2, 99)),
      },
    };
  });
}

function nextLinks(links: TrafficLink[], nodes: GlobeNode[]): TrafficLink[] {
  return links.map((link) => {
    const from = nodes.find((node) => node.id === link.fromId);
    const to = nodes.find((node) => node.id === link.toId);
    if (!from || !to || from.status === "offline" || to.status === "offline") {
      return { ...link, mbps: 0, packets: 0, status: "offline" };
    }

    const mbps = clamp(link.mbps === 0 ? 180 : link.mbps + (Math.random() - 0.45) * 90, 40, 1400);
    const packets = Math.round(clamp(link.packets + (Math.random() - 0.5) * 900, 400, 22000));
    const status: SystemStatus =
      from.status === "alert" || to.status === "alert"
        ? "alert"
        : from.status === "degraded" || to.status === "degraded"
          ? "degraded"
          : "online";

    return { ...link, mbps: round1(mbps), packets, status };
  });
}

function pick<T>(items: T[]): T | undefined {
  return items[Math.floor(Math.random() * items.length)];
}

function nextEvent(nodes: GlobeNode[], links: TrafficLink[]): ActivityEvent {
  const roll = Math.random();
  const liveNodes = nodes.filter((node) => node.status !== "offline");
  const node = pick(liveNodes) ?? nodes[0];
  const time = clock();

  if (!node) {
    return {
      id: crypto.randomUUID(),
      title: "Mesh idle",
      detail: "No nodes are reporting.",
      time,
      status: "offline",
      source: "intel-core",
    };
  }

  if (roll < 0.14) {
    return {
      id: crypto.randomUUID(),
      title: "Anomaly flagged",
      detail: `Unusual auth volume on ${node.name}.`,
      time,
      status: "alert",
      source: node.operator,
    };
  }

  if (roll < 0.34) {
    return {
      id: crypto.randomUUID(),
      title: "Latency drift",
      detail: `${node.name} latency is ${node.latencyMs.toFixed(0)} ms at ${node.load.toFixed(0)}% load.`,
      time,
      status: node.status,
      source: node.operator,
    };
  }

  if (roll < 0.5) {
    return {
      id: crypto.randomUUID(),
      title: "Beacon nominal",
      detail: `${node.name} beacon acknowledged at ${node.packetsPerSec.toLocaleString()} pkt/s.`,
      time,
      status: node.status,
      source: node.operator,
    };
  }

  const liveLinks = links.filter((link) => link.status !== "offline");
  const darkLinks = links.filter((link) => link.status === "offline");
  const link = roll > 0.92 ? pick(darkLinks) ?? pick(liveLinks) : pick(liveLinks) ?? pick(links);
  const from = nodes.find((item) => item.id === link?.fromId);
  const to = nodes.find((item) => item.id === link?.toId);

  if (from && to && link) {
    const dark = link.status === "offline";
    return {
      id: crypto.randomUUID(),
      title: dark ? "Link dark" : "Traffic shift",
      detail: dark
        ? `${from.name} → ${to.name} is carrying no traffic.`
        : `${from.name} → ${to.name} is carrying ${link.mbps.toFixed(0)} Mbps.`,
      time,
      status: link.status,
      source: from.operator,
    };
  }

  return {
    id: crypto.randomUUID(),
    title: "Beacon nominal",
    detail: `${node.name} beacon acknowledged.`,
    time,
    status: node.status,
    source: node.operator,
  };
}

export function useLiveMesh() {
  const applyTelemetry = useSystemStore((state) => state.applyTelemetry);
  const pushActivity = useSystemStore((state) => state.pushActivity);

  useEffect(() => {
    const telemetry = window.setInterval(() => {
      const state = useSystemStore.getState();
      const nodes = nextNodes(state.nodes);
      applyTelemetry(nodes, nextLinks(state.links, nodes));
    }, 1600);

    const feed = window.setInterval(() => {
      const state = useSystemStore.getState();
      pushActivity(nextEvent(state.nodes, state.links));
    }, 4200);

    return () => {
      window.clearInterval(telemetry);
      window.clearInterval(feed);
    };
  }, [applyTelemetry, pushActivity]);
}
