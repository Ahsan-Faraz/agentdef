"use client";

import { useState } from "react";
import { Check, Copy, Loader2, Plug, Search } from "lucide-react";
import { PageTitle, Widget } from "@/components/alpha/ui";
import { Segmented } from "@/components/dashboard/segmented";
import { toast } from "@/hooks/use-ui";
import { cn } from "@/lib/utils";

/* Mock settings: nothing here is saved or sent anywhere yet. */

type Status = "connected" | "connecting" | "available";
type Access = "Read only" | "Can block";

interface Connector {
  id: string;
  name: string;
  category: "Identity" | "Cloud" | "Endpoint" | "Network" | "Chat" | "Ticketing";
  does: string;
  access: Access;
  status: Status;
}

const initialConnectors: Connector[] = [
  { id: "entra", name: "Microsoft Entra ID", category: "Identity", does: "Sign-ins, users, sessions", access: "Can block", status: "connected" },
  { id: "okta", name: "Okta", category: "Identity", does: "Sign-ins and MFA events", access: "Can block", status: "available" },
  { id: "gws", name: "Google Workspace", category: "Identity", does: "Logins, Drive sharing", access: "Read only", status: "available" },
  { id: "aws", name: "AWS", category: "Cloud", does: "CloudTrail, security groups", access: "Can block", status: "connected" },
  { id: "azure", name: "Azure", category: "Cloud", does: "Activity logs, NSGs", access: "Can block", status: "available" },
  { id: "crowdstrike", name: "CrowdStrike", category: "Endpoint", does: "Device alerts, isolate host", access: "Can block", status: "available" },
  { id: "suricata", name: "Suricata", category: "Network", does: "Network alerts (this lab)", access: "Read only", status: "connected" },
  { id: "paloalto", name: "Palo Alto", category: "Network", does: "Firewall rules and blocks", access: "Can block", status: "available" },
  { id: "slack", name: "Slack", category: "Chat", does: "Approve blocks from a message", access: "Read only", status: "connected" },
  { id: "teams", name: "Microsoft Teams", category: "Chat", does: "Approve blocks from a message", access: "Read only", status: "available" },
  { id: "jira", name: "Jira", category: "Ticketing", does: "Open a ticket per incident", access: "Read only", status: "available" },
];

const tabs = ["integrations", "agent", "notifications", "general"] as const;
type Tab = (typeof tabs)[number];

export function SettingsView() {
  const [tab, setTab] = useState<Tab>("integrations");
  return (
    <div className="mx-auto max-w-[1600px] space-y-5">
      <PageTitle title="Settings" description="Connect your platforms and decide how the agent behaves. Preview only: changes here are not saved yet.">
        <Segmented options={tabs} value={tab} onChange={setTab} label="Settings section" />
      </PageTitle>
      {tab === "integrations" && <Integrations />}
      {tab === "agent" && <AgentSettings />}
      {tab === "notifications" && <Notifications />}
      {tab === "general" && <General />}
    </div>
  );
}

/* ---------------- Integrations ---------------- */

function Integrations() {
  const [items, setItems] = useState(initialConnectors);
  const [q, setQ] = useState("");
  const [copied, setCopied] = useState(false);
  const endpoint = "https://mcp.aegis.example/v1/lab";
  const connected = items.filter((c) => c.status === "connected").length;
  const shown = items.filter((c) => `${c.name} ${c.category} ${c.does}`.toLowerCase().includes(q.toLowerCase()));

  const set = (id: string, status: Status) => setItems((all) => all.map((c) => (c.id === id ? { ...c, status } : c)));
  const connect = (c: Connector) => {
    set(c.id, "connecting");
    window.setTimeout(() => {
      set(c.id, "connected");
      toast(`${c.name} connected. It starts in dry run.`, () => set(c.id, "available"));
    }, 1400);
  };
  const disconnect = (c: Connector) => {
    set(c.id, "available");
    toast(`${c.name} disconnected`, () => set(c.id, "connected"));
  };
  const copy = () => {
    void navigator.clipboard?.writeText(endpoint);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <>
      <section className="panel grid grid-cols-[minmax(0,1fr)] gap-6 p-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
        <div className="flex items-start gap-4">
          <span className="grid size-11 shrink-0 place-items-center rounded-[10px] border border-line-strong bg-surface-2">
            <Plug className="size-5" strokeWidth={1.7} />
          </span>
          <div className="min-w-0">
            <h2 className="text-[19px] font-semibold tracking-[-0.02em]">Connect with MCP</h2>
            <p className="mt-1 max-w-[620px] text-[14px] text-muted">
              Pick a platform, sign in, done. No keys to copy and no config files. Every new connection starts in dry run, so it only watches until you trust it.
            </p>
            <div className="mt-4 flex max-w-[520px] items-center gap-2 rounded-[8px] border border-line bg-bg py-1.5 pr-1.5 pl-3">
              <span className="text-[12px] text-subtle">MCP endpoint</span>
              <code className="min-w-0 flex-1 truncate font-mono text-[12.5px]">{endpoint}</code>
              <button onClick={copy} className="inline-flex h-7 items-center gap-1.5 rounded-[6px] border border-line px-2.5 text-[12px] text-muted hover:text-fg">
                {copied ? <Check className="size-3.5 text-ok" /> : <Copy className="size-3.5" />}
                {copied ? "Copied" : "Copy"}
              </button>
            </div>
          </div>
        </div>
        <dl className="flex gap-8 lg:border-l lg:border-line lg:pl-8">
          <div>
            <dt className="text-[12.5px] text-subtle">Connected</dt>
            <dd className="mt-1 text-[40px] leading-none font-bold tracking-[-0.05em] text-ok num">{connected}</dd>
          </div>
          <div>
            <dt className="text-[12.5px] text-subtle">Available</dt>
            <dd className="mt-1 text-[40px] leading-none font-bold tracking-[-0.05em] num">{items.length - connected}</dd>
          </div>
        </dl>
      </section>

      <Widget
        title="Platforms"
        hint="One click to connect. You see what each one may do before it connects."
        action={
          <label className="flex h-9 w-[220px] items-center gap-2 rounded-[8px] border border-line bg-bg px-3 text-[13px]">
            <Search className="size-3.5 text-subtle" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search platforms" className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-faint" />
          </label>
        }
      >
        <ul className="grid grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((c) => (
            <li key={c.id} className={cn("flex flex-col rounded-[10px] border p-4 transition-colors", c.status === "connected" ? "border-ok/30 bg-ok/[0.04]" : "border-line bg-surface")}>
              <div className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-[8px] border border-line-strong bg-surface-2 text-[13px] font-bold tracking-[-0.02em]">
                  {c.name
                    .split(" ")
                    .map((w) => w[0])
                    .join("")
                    .slice(0, 2)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[15px] font-semibold">{c.name}</p>
                  <p className="text-[12.5px] text-subtle">{c.category}</p>
                </div>
                {c.status === "connected" && (
                  <span className="inline-flex items-center gap-1.5 text-[12px] text-ok">
                    <span className="beat size-1.5 rounded-full bg-ok" />
                    Connected
                  </span>
                )}
              </div>
              <p className="mt-3 text-[13px] text-muted">{c.does}</p>
              <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3">
                <span className={cn("rounded-full border px-2 py-0.5 text-[11.5px]", c.access === "Can block" ? "border-wait/40 text-wait" : "border-line-strong text-subtle")}>{c.access}</span>
                {c.status === "connected" ? (
                  <button onClick={() => disconnect(c)} className="h-8 rounded-[7px] px-3 text-[12.5px] text-subtle hover:text-threat">
                    Disconnect
                  </button>
                ) : (
                  <button
                    onClick={() => connect(c)}
                    disabled={c.status === "connecting"}
                    className="inline-flex h-8 items-center gap-1.5 rounded-[7px] bg-fg px-3.5 text-[12.5px] font-semibold text-bg hover:bg-fg/90 disabled:opacity-70"
                  >
                    {c.status === "connecting" && <Loader2 className="size-3.5 animate-spin" />}
                    {c.status === "connecting" ? "Connecting" : "Connect"}
                  </button>
                )}
              </div>
            </li>
          ))}
          {!shown.length && <li className="col-span-full py-10 text-center text-[14px] text-subtle">No platform matches “{q}”.</li>}
        </ul>
      </Widget>
    </>
  );
}

/* ---------------- Agent ---------------- */

function AgentSettings() {
  const [mode, setMode] = useState("Approve");
  const [ttl, setTtl] = useState("30 min");
  const [rules, setRules] = useState({ critical: true, internal: true, lowAuto: false, explain: true });
  const flip = (k: keyof typeof rules) => setRules((r) => ({ ...r, [k]: !r[k] }));
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 xl:grid-cols-2">
      <Widget title="Default mode" hint="What the agent does with a new connection or after a restart">
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Default mode">
          {[
            ["Dry run", "Watch only"],
            ["Approve", "You say yes"],
            ["Auto", "Acts in the rules"],
          ].map(([m, d]) => (
            <button key={m} role="radio" aria-checked={mode === m} onClick={() => setMode(m)} className={cn("rounded-[10px] border p-4 text-left transition-colors", mode === m ? "border-fg bg-surface-2" : "border-line hover:border-line-strong")}>
              <span className="block text-[15px] font-semibold">{m}</span>
              <span className="text-[12.5px] text-subtle">{d}</span>
            </button>
          ))}
        </div>
        <Row label="Block length" hint="Blocks expire on their own after this">
          <Segmented options={["15 min", "30 min", "2 h", "24 h"] as const} value={ttl as "30 min"} onChange={setTtl} label="Block length" />
        </Row>
      </Widget>
      <Widget title="Safety rules" hint="Limits the agent never crosses, in any mode">
        <Toggle label="Always ask before blocking a critical device" on={rules.critical} onChange={() => flip("critical")} />
        <Toggle label="Never block internal addresses automatically" on={rules.internal} onChange={() => flip("internal")} />
        <Toggle label="Auto-approve low-risk blocks" on={rules.lowAuto} onChange={() => flip("lowAuto")} />
        <Toggle label="Explain every verdict with evidence" on={rules.explain} onChange={() => flip("explain")} />
      </Widget>
    </div>
  );
}

/* ---------------- Notifications ---------------- */

function Notifications() {
  const [ch, setCh] = useState({ slack: true, email: true, teams: false });
  const [level, setLevel] = useState<"all" | "medium+" | "high">("medium+");
  const flip = (k: keyof typeof ch) => setCh((c) => ({ ...c, [k]: !c[k] }));
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 xl:grid-cols-2">
      <Widget title="Where to tell you" hint="Approvals can be answered straight from Slack or Teams">
        <Toggle label="Slack · #security-alerts" on={ch.slack} onChange={() => flip("slack")} />
        <Toggle label="Email · security team" on={ch.email} onChange={() => flip("email")} />
        <Toggle label="Microsoft Teams" on={ch.teams} onChange={() => flip("teams")} />
      </Widget>
      <Widget title="What to tell you" hint="Blocks waiting for approval are always sent">
        <Row label="Alert level" hint="Lowest severity that sends a message">
          <Segmented options={["all", "medium+", "high"] as const} value={level} onChange={setLevel} label="Alert level" />
        </Row>
      </Widget>
    </div>
  );
}

/* ---------------- General ---------------- */

function General() {
  return (
    <Widget title="Workspace" hint="Basic details for this console">
      <div className="grid max-w-[720px] grid-cols-[minmax(0,1fr)] gap-4 sm:grid-cols-2">
        <Field label="Workspace name" defaultValue="Alpha Shield · lab" />
        <Field label="Time zone" defaultValue="UTC" />
        <Field label="Keep alert history" defaultValue="90 days" />
        <Field label="Owner email" defaultValue="security@example.com" />
      </div>
      <button onClick={() => toast("Preview only: settings are not saved yet")} className="mt-6 h-9 rounded-[8px] bg-fg px-4 text-[13px] font-semibold text-bg hover:bg-fg/90">
        Save changes
      </button>
    </Widget>
  );
}

/* ---------------- bits ---------------- */

function Row({ label, hint, children }: { label: string; hint: string; children: React.ReactNode }) {
  return (
    <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
      <div>
        <p className="text-[14px] font-medium">{label}</p>
        <p className="text-[12.5px] text-subtle">{hint}</p>
      </div>
      {children}
    </div>
  );
}

function Toggle({ label, on, onChange }: { label: string; on: boolean; onChange: () => void }) {
  return (
    <button role="switch" aria-checked={on} onClick={onChange} className="flex w-full items-center justify-between gap-4 border-b border-line py-3.5 text-left last:border-b-0">
      <span className="text-[14px]">{label}</span>
      <span className={cn("relative h-5 w-9 shrink-0 rounded-full transition-colors", on ? "bg-ok" : "bg-raise")}>
        <span className={cn("absolute top-0.5 size-4 rounded-full bg-fg transition-transform", on ? "translate-x-[18px]" : "translate-x-0.5")} />
      </span>
    </button>
  );
}

function Field({ label, defaultValue }: { label: string; defaultValue: string }) {
  return (
    <label className="block">
      <span className="text-[12.5px] text-subtle">{label}</span>
      <input defaultValue={defaultValue} className="mt-1.5 h-10 w-full rounded-[8px] border border-line bg-bg px-3 text-[14px] outline-none focus:border-line-strong" />
    </label>
  );
}
