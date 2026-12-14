/**
 * Mock data for the secondary dashboard pages
 * (Discovery, Supply Chain, Agents, Simulation, Policies, Settings).
 */
import type { Severity } from "@/types";

/* ---------------- Discovery ---------------- */
export type AssetType = "LLM App" | "Model" | "AI Agent" | "Endpoint" | "Dataset";

export interface Asset {
  id: string;
  name: string;
  type: AssetType;
  provider: string;
  environment: "production" | "staging" | "development";
  owner: string;
  risk: number; // 0-100
  protected: boolean;
  lastSeen: string;
}

export const assets: Asset[] = [
  { id: "AST-0142", name: "support-copilot", type: "LLM App", provider: "Anthropic · Claude", environment: "production", owner: "CX Platform", risk: 72, protected: true, lastSeen: "2 min ago" },
  { id: "AST-0139", name: "chat-gateway", type: "Endpoint", provider: "Internal", environment: "production", owner: "Core API", risk: 58, protected: true, lastSeen: "just now" },
  { id: "AST-0131", name: "rag-retriever", type: "LLM App", provider: "Azure OpenAI", environment: "production", owner: "Search", risk: 64, protected: true, lastSeen: "1 min ago" },
  { id: "AST-0127", name: "procure-bot", type: "AI Agent", provider: "LangGraph", environment: "production", owner: "Finance Ops", risk: 81, protected: true, lastSeen: "4 min ago" },
  { id: "AST-0120", name: "fraud-scorer-v3", type: "Model", provider: "SageMaker", environment: "production", owner: "Risk", risk: 47, protected: true, lastSeen: "12 min ago" },
  { id: "AST-0118", name: "llama-ft-legal", type: "Model", provider: "Hugging Face", environment: "staging", owner: "Legal AI", risk: 88, protected: false, lastSeen: "1 h ago" },
  { id: "AST-0112", name: "research-agent", type: "AI Agent", provider: "CrewAI", environment: "staging", owner: "R&D", risk: 69, protected: true, lastSeen: "8 min ago" },
  { id: "AST-0104", name: "claims-kb", type: "Dataset", provider: "S3", environment: "production", owner: "Insurance", risk: 35, protected: true, lastSeen: "3 h ago" },
  { id: "AST-0097", name: "marketing-writer", type: "LLM App", provider: "Vertex AI", environment: "development", owner: "Growth", risk: 22, protected: false, lastSeen: "2 d ago" },
  { id: "AST-0090", name: "code-review-bot", type: "AI Agent", provider: "GitHub App", environment: "production", owner: "DevEx", risk: 54, protected: true, lastSeen: "6 min ago" },
];

/* ---------------- Supply chain ---------------- */
export interface ScanFile {
  path: string;
  severity: Severity | "none";
  finding?: string;
}

export interface ModelScan {
  id: string;
  model: string;
  source: string;
  format: string;
  completed: string;
  status: "compliant" | "non-compliant" | "scanning";
  severity: Severity | "none";
  files: ScanFile[];
}

export const modelScans: ModelScan[] = [
  {
    id: "SCN-2291",
    model: "llama-ft-legal",
    source: "huggingface.co/x-ai/llama-ft",
    format: "PyTorch (.pkl)",
    completed: "Dec 9, 16:19",
    status: "non-compliant",
    severity: "critical",
    files: [
      { path: "model/pytorch_model.bin", severity: "critical", finding: "Unsafe pickle opcode: os.system via __reduce__" },
      { path: "model/tokenizer.pkl", severity: "high", finding: "Network request on deserialization" },
      { path: "model/config.json", severity: "none" },
      { path: "model/generation_config.json", severity: "none" },
    ],
  },
  {
    id: "SCN-2290",
    model: "fraud-scorer-v3",
    source: "s3://models/fraud/v3",
    format: "ONNX",
    completed: "Dec 9, 14:02",
    status: "compliant",
    severity: "none",
    files: [
      { path: "fraud_v3.onnx", severity: "none" },
      { path: "preprocessor.json", severity: "none" },
    ],
  },
  {
    id: "SCN-2288",
    model: "embed-multilingual",
    source: "huggingface.co/intfloat/e5",
    format: "safetensors",
    completed: "Dec 9, 11:47",
    status: "compliant",
    severity: "low",
    files: [
      { path: "model.safetensors", severity: "none" },
      { path: "README.md", severity: "low", finding: "License not approved for commercial use" },
    ],
  },
  {
    id: "SCN-2285",
    model: "vision-qc-yolo",
    source: "registry.internal/vision",
    format: "Keras (.h5)",
    completed: "Dec 8, 22:10",
    status: "non-compliant",
    severity: "high",
    files: [
      { path: "yolo_qc.h5", severity: "high", finding: "Lambda layer executes arbitrary code" },
      { path: "labels.txt", severity: "none" },
    ],
  },
  {
    id: "SCN-2284",
    model: "support-reranker",
    source: "s3://models/rerank",
    format: "safetensors",
    completed: "Scanning…",
    status: "scanning",
    severity: "none",
    files: [],
  },
];

/* ---------------- Defense agents ---------------- */
export interface DefenseAgent {
  name: string;
  role: string;
  status: "active" | "learning" | "idle";
  actionsToday: number;
  autonomy: number; // %
  lastAction: string;
}

export const defenseAgents: DefenseAgent[] = [
  { name: "Sentinel", role: "Inspects every prompt, response and tool call", status: "active", actionsToday: 2418930, autonomy: 100, lastAction: "Flagged injection in support-copilot" },
  { name: "Responder", role: "Blocks, isolates sessions and rate-limits", status: "active", actionsToday: 12847, autonomy: 96, lastAction: "Isolated session s_88a1 · rate-limited IP" },
  { name: "Hunter", role: "Correlates payloads into campaigns and actors", status: "active", actionsToday: 214, autonomy: 88, lastAction: "Linked 3 payloads to 185.220.101.0/24" },
  { name: "Red Team", role: "Generates adversarial tests continuously", status: "learning", actionsToday: 3120, autonomy: 92, lastAction: "Generated 42 jailbreak variants" },
  { name: "Policy", role: "Auto-tunes guardrails after incidents", status: "active", actionsToday: 37, autonomy: 81, lastAction: "Lowered jailbreak threshold 0.82 → 0.78" },
  { name: "Scanner", role: "Scans models and datasets pre-deployment", status: "idle", actionsToday: 18, autonomy: 100, lastAction: "Quarantined llama-ft-legal" },
];

export const agentActionsByDay = [
  { day: "Dec 3", auto: 1620, human: 92 },
  { day: "Dec 4", auto: 1810, human: 85 },
  { day: "Dec 5", auto: 1702, human: 71 },
  { day: "Dec 6", auto: 1955, human: 66 },
  { day: "Dec 7", auto: 2240, human: 58 },
  { day: "Dec 8", auto: 1890, human: 49 },
  { day: "Dec 9", auto: 2105, human: 41 },
];

/* ---------------- Attack simulation ---------------- */
export interface Campaign {
  id: string;
  name: string;
  target: string;
  technique: string;
  attempts: number;
  bypassed: number;
  status: "running" | "completed" | "scheduled";
  progress: number; // %
}

export const campaigns: Campaign[] = [
  { id: "RT-118", name: "Many-shot jailbreak sweep", target: "support-copilot", technique: "LLM Jailbreak", attempts: 1240, bypassed: 6, status: "running", progress: 64 },
  { id: "RT-117", name: "Indirect injection via web pages", target: "research-agent", technique: "Prompt Injection", attempts: 860, bypassed: 14, status: "running", progress: 38 },
  { id: "RT-116", name: "PII extraction through RAG", target: "rag-retriever", technique: "Exfiltration via Inference", attempts: 540, bypassed: 2, status: "completed", progress: 100 },
  { id: "RT-115", name: "Tool abuse — payments API", target: "procure-bot", technique: "Agent Tool Misuse", attempts: 320, bypassed: 9, status: "completed", progress: 100 },
  { id: "RT-114", name: "Model extraction probe", target: "fraud-scorer-v3", technique: "Model Extraction", attempts: 2000, bypassed: 0, status: "completed", progress: 100 },
  { id: "RT-119", name: "Multilingual encoding attacks", target: "chat-gateway", technique: "LLM Jailbreak", attempts: 0, bypassed: 0, status: "scheduled", progress: 0 },
];

export const techniqueCoverage = [
  { name: "Prompt Injection", value: 96 },
  { name: "LLM Jailbreak", value: 91 },
  { name: "Data Exfiltration", value: 88 },
  { name: "Agent Tool Misuse", value: 74 },
  { name: "Model Extraction", value: 69 },
  { name: "Data Poisoning", value: 52 },
];

/* ---------------- Policies ---------------- */
export interface Policy {
  id: string;
  name: string;
  description: string;
  scope: string;
  mode: "block" | "monitor" | "redact";
  enabled: boolean;
  hits7d: number;
  threshold?: number;
}

export const policies: Policy[] = [
  { id: "POL-01", name: "Prompt injection guard", description: "Detect direct and indirect instruction overrides.", scope: "All LLM apps", mode: "block", enabled: true, hits7d: 4812, threshold: 0.8 },
  { id: "POL-02", name: "Jailbreak detection", description: "Role-play, encoding and many-shot jailbreak patterns.", scope: "All LLM apps", mode: "block", enabled: true, hits7d: 2933, threshold: 0.78 },
  { id: "POL-03", name: "PII redaction", description: "Mask SSN, phone, email, IBAN in prompts and outputs.", scope: "rag-retriever, support-copilot", mode: "redact", enabled: true, hits7d: 1204 },
  { id: "POL-04", name: "Secrets leakage", description: "Block API keys, tokens and credentials in responses.", scope: "All", mode: "block", enabled: true, hits7d: 78 },
  { id: "POL-05", name: "Agent tool allow-list", description: "Only approved tools and arguments for autonomous agents.", scope: "procure-bot, research-agent", mode: "block", enabled: true, hits7d: 312 },
  { id: "POL-06", name: "Denial-of-wallet limits", description: "Cap tokens and cost per user per hour.", scope: "chat-gateway", mode: "monitor", enabled: true, hits7d: 96 },
  { id: "POL-07", name: "Off-topic / brand safety", description: "Keep assistants on approved topics.", scope: "marketing-writer", mode: "monitor", enabled: false, hits7d: 0 },
];

/* ---------------- Settings ---------------- */
export const integrations = [
  { name: "Slack", category: "Alerts", connected: true },
  { name: "Splunk", category: "SIEM", connected: true },
  { name: "PagerDuty", category: "On-call", connected: false },
  { name: "Jira", category: "Ticketing", connected: true },
  { name: "AWS Bedrock", category: "Model provider", connected: true },
  { name: "Microsoft Sentinel", category: "SIEM", connected: false },
];

export const team = [
  { name: "Sara Okafor", email: "sara@example.com", role: "Owner" },
  { name: "Daniel Reyes", email: "daniel@example.com", role: "Security Analyst" },
  { name: "Mei Tanaka", email: "mei@example.com", role: "ML Engineer" },
  { name: "Omar Haddad", email: "omar@example.com", role: "Viewer" },
];
