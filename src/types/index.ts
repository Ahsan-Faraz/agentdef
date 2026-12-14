export type Severity = "critical" | "high" | "medium" | "low";

export type DetectionStatus = "blocked" | "quarantined" | "investigating" | "allowed";

export interface Detection {
  id: string;
  time: string;
  category: string;
  severity: Severity;
  source: string;
  target: string;
  status: DetectionStatus;
  atlas: string; // MITRE ATLAS technique id
  confidence: number; // 0..1
}

export interface AgentEvent {
  id: string;
  time: string;
  agent: string;
  message: string;
  tone: "info" | "success" | "warn" | "danger";
}

export interface AttackArc {
  from: [number, number]; // [lat, lng]
  to: [number, number];
  severity: Severity;
}
