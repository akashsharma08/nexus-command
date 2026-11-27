export type SystemStatus = "online" | "degraded" | "offline" | "alert";

export type SectionId = "overview" | "network" | "systems" | "intel" | "command";

export interface Metric {
  id: string;
  label: string;
  value: number;
  unit: string;
  change: number;
  status: SystemStatus;
}

export interface MetricSample {
  time: string;
  cpu: number;
  memory: number;
  network: number;
}

export interface ActivityEvent {
  id: string;
  title: string;
  detail: string;
  time: string;
  status: SystemStatus;
  source: string;
}

export interface Hardware {
  cpu: number;
  memory: number;
  disk: number;
  temperature: number;
  nic: number;
}

export interface HardwareSample {
  time: string;
  cpu: number;
  memory: number;
  disk: number;
  temperature: number;
}

export interface GlobeNode {
  id: string;
  name: string;
  region: string;
  lat: number;
  lon: number;
  status: SystemStatus;
  load: number;
  latencyMs: number;
  throughput: number;
  packetsPerSec: number;
  uptimeHours: number;
  operator: string;
  services: string[];
  peers: string[];
  hardware: Hardware;
}

export interface IntelReport {
  id: string;
  nodeId: string;
  title: string;
  summary: string;
  priority: SystemStatus;
  time: string;
}

export interface TrafficLink {
  id: string;
  fromId: string;
  toId: string;
  mbps: number;
  packets: number;
  status: SystemStatus;
}

export interface CommandMessage {
  id: string;
  role: "operator" | "nexus";
  text: string;
  time: string;
  status?: "streaming" | "done" | "error";
  error?: string;
}

export interface Notice {
  id: string;
  title: string;
  detail: string;
  time: string;
  status: SystemStatus;
  source: string;
  read: boolean;
}
