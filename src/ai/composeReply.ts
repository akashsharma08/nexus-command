import type { ActivityEvent, GlobeNode, Metric, TrafficLink } from "../types/index.ts";

export interface MeshSnapshot {
  nodes: GlobeNode[];
  links: TrafficLink[];
  metrics: Metric[];
  activity: ActivityEvent[];
  selectedNodeId: string | null;
}

function fold(value: string) {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "");
}

export function nodeFromPrompt(prompt: string, nodes: GlobeNode[]) {
  const folded = fold(prompt);
  const byName = nodes.find((node) => folded.includes(fold(node.name)));
  if (byName) return byName;
  return nodes.find((node) => new RegExp(`\\b${node.id}\\b`, "i").test(folded));
}

function nodeName(nodes: GlobeNode[], id: string) {
  return nodes.find((node) => node.id === id)?.name ?? id;
}

function metricLine(metrics: Metric[]) {
  return metrics.map((metric) => `${metric.label} ${metric.value}${metric.unit}`).join(" · ");
}

function briefNode(node: GlobeNode) {
  const peers = node.peers.length > 0 ? node.peers.join(", ") : "none";
  return [
    `## ${node.name}`,
    `**${node.status}** · ${node.region} · \`${node.operator}\``,
    "",
    `- Load **${node.load.toFixed(0)}%**`,
    `- Latency **${node.status === "offline" ? "dark" : `${node.latencyMs.toFixed(0)} ms`}**`,
    `- Throughput **${node.status === "offline" ? "0" : node.throughput.toFixed(0)} Mbps**`,
    `- Hardware CPU **${node.hardware.cpu.toFixed(0)}%**, memory **${node.hardware.memory.toFixed(0)}%**, disk **${node.hardware.disk.toFixed(0)}%**, NIC **${node.hardware.nic.toFixed(0)}%**, temp **${node.hardware.temperature.toFixed(0)}°C**`,
    `- Services ${node.services.map((service) => `\`${service}\``).join(", ")}`,
    `- Peers ${peers}`,
  ].join("\n");
}

function recommendation(snapshot: MeshSnapshot) {
  const offline = snapshot.nodes.filter((node) => node.status === "offline");
  const degraded = snapshot.nodes.filter((node) => node.status === "degraded" || node.status === "alert");
  if (offline.length > 0) {
    return `Keep ${offline.map((node) => `**${node.name}**`).join(", ")} out of rotation until the handshake recovers.`;
  }
  if (degraded.length > 0) {
    const hottest = [...degraded].sort((a, b) => b.load - a.load)[0];
    return hottest
      ? `Shift new sessions away from **${hottest.name}** until load drops under 75%.`
      : "Watch the degraded path.";
  }
  return "The mesh is clear. No failover is required.";
}

function briefStatus(snapshot: MeshSnapshot) {
  const up = snapshot.nodes.filter((node) => node.status !== "offline").length;
  const watch = snapshot.nodes.filter((node) => node.status !== "online");
  const lines = [
    "## Mesh status",
    `**${up}/${snapshot.nodes.length}** nodes are up. Cluster meters: ${metricLine(snapshot.metrics)}.`,
    "",
  ];
  if (watch.length === 0) {
    lines.push("Every node is **online**.");
  } else {
    lines.push("### Attention");
    for (const node of watch) {
      lines.push(`- **${node.name}** is ${node.status} at ${node.load.toFixed(0)}% load.`);
    }
  }
  lines.push("", recommendation(snapshot));
  return lines.join("\n");
}

function briefLinks(snapshot: MeshSnapshot) {
  const lines = ["## Links", ""];
  for (const link of snapshot.links) {
    const from = nodeName(snapshot.nodes, link.fromId);
    const to = nodeName(snapshot.nodes, link.toId);
    const volume = link.status === "offline" ? "dark" : `${link.mbps.toFixed(0)} Mbps · ${link.packets.toLocaleString()} pkt`;
    lines.push(`- **${from} → ${to}** · ${link.status} · ${volume}`);
  }
  const concern = snapshot.links.filter((link) => link.status !== "online");
  lines.push("");
  lines.push(
    concern.length > 0
      ? `${concern.length} link${concern.length === 1 ? "" : "s"} need attention.`
      : "Every live link is inside budget.",
  );
  return lines.join("\n");
}

function briefHardware(snapshot: MeshSnapshot) {
  const ranked = [...snapshot.nodes].sort((a, b) => b.hardware.temperature - a.hardware.temperature);
  const lines = ["## Hardware", ""];
  for (const node of ranked) {
    lines.push(
      `- **${node.name}** CPU ${node.hardware.cpu.toFixed(0)}% · memory ${node.hardware.memory.toFixed(0)}% · temp ${node.hardware.temperature.toFixed(0)}°C · ${node.status}`,
    );
  }
  const hottest = ranked[0];
  lines.push("");
  lines.push(hottest ? `Hottest chassis: **${hottest.name}** at ${hottest.hardware.temperature.toFixed(0)}°C.` : "No hardware is reporting.");
  return lines.join("\n");
}

function briefIntel(snapshot: MeshSnapshot) {
  const open = snapshot.activity.filter((event) => event.status !== "online").slice(0, 6);
  const lines = ["## Open intel", ""];
  if (open.length === 0) {
    lines.push("No alert, degraded, or offline events are in the log.");
    return lines.join("\n");
  }
  for (const event of open) {
    lines.push(`- **${event.title}** (${event.status}) — ${event.detail} \`${event.source}\` ${event.time}`);
  }
  return lines.join("\n");
}

export function composeReply(prompt: string, snapshot: MeshSnapshot) {
  const folded = fold(prompt.trim());
  const named = nodeFromPrompt(prompt, snapshot.nodes);
  const selected = snapshot.nodes.find((node) => node.id === snapshot.selectedNodeId) ?? snapshot.nodes[0];

  if (folded === "help" || folded.includes("what can you")) {
    return [
      "## Nexus",
      "I read the live mesh before answering: nodes, links, hardware, metrics, and the event log.",
      "",
      "- Mesh status and who is down",
      "- Links that need attention",
      "- A brief for the selected node, or any city you name",
      "- Hottest hardware",
      "- Open intel",
      "",
      "`select <city>` focuses a node for the rest of the console.",
    ].join("\n");
  }

  if (folded.startsWith("select ")) {
    if (!named) {
      return `## No match\nNothing in the mesh matches **${prompt.slice(7).trim()}**.`;
    }
    return [`Focused **${named.name}**.`, "", briefNode(named)].join("\n");
  }

  if (named && !folded.includes("mesh status") && !folded.includes("which links")) {
    return briefNode(named);
  }

  if (folded.includes("link") || folded.includes("traffic") || folded.includes("attention")) {
    return briefLinks(snapshot);
  }

  if (folded.includes("hardware") || folded.includes("hottest") || folded.includes("temperature") || folded.includes("cpu")) {
    return briefHardware(snapshot);
  }

  if (folded.includes("intel") || folded.includes("alert") || folded.includes("anomal") || folded.includes("event")) {
    return briefIntel(snapshot);
  }

  if (folded.includes("selected node") || folded.includes("this node") || folded.includes("current node")) {
    return selected ? briefNode(selected) : "## No node\nSelect a node on the mesh first.";
  }

  if (folded.includes("status") || folded.includes("mesh") || folded.includes("who is")) {
    return briefStatus(snapshot);
  }

  const lines = [
    "## Brief",
    `You asked: **${prompt.trim()}**`,
    "",
    briefStatus(snapshot),
    "",
    selected ? `Selected node is **${selected.name}** (${selected.status}).` : "",
    "",
    recommendation(snapshot),
  ];
  return lines.filter((line) => line !== "").join("\n");
}
