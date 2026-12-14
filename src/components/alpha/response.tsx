"use client";

import { useEffect, useState } from "react";
import { AgentStatus } from "@/components/alpha/live";
import { PageTitle, Widget } from "@/components/alpha/ui";
import { eventInfo, modeInfo, ruleInfo, type Mode } from "@/data/alpha";
import { ago, clock, commands, countdown, restore, snapshot, useAlpha } from "@/hooks/use-alpha";
import { toast } from "@/hooks/use-ui";
import { cn } from "@/lib/utils";

/* One calm palette: cobalt = the agent acting, amber = waiting on a human,
   green = confirmed, red only for failures. */
const toneDot = {
  brand: "bg-brand",
  ok: "bg-ok",
  warn: "bg-high",
  bad: "bg-critical",
  muted: "bg-graphite",
} as const;

const modes = Object.keys(modeInfo) as Mode[];

/** Run an operator command and offer Undo in a toast. */
function run(message: string, fn: () => void) {
  const snap = snapshot();
  fn();
  toast(message, () => {
    restore(snap, message);
    toast("Undone");
  });
}

export function ResponseView() {
  const s = useAlpha();
  const live = s.now !== null;
  const flagged = s.blocks.filter((b) => b.review_flagged).length;
  const [confirmAuto, setConfirmAuto] = useState(false);
  const chooseMode = (m: Mode) => {
    if (m === s.mode) return;
    if (m === "auto") return setConfirmAuto(true);
    run(`Switched to ${modeInfo[m].label} mode`, () => commands.setMode(m));
  };

  return (
    <div className="mx-auto max-w-[1600px] space-y-5">
      <PageTitle title="Response" description="How the agent acts on detections, and where a human decides.">
        <AgentStatus />
      </PageTitle>

      {/* mode + summary */}
      <section className="clay grid gap-6 p-5 sm:p-6 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
        <div>
          <p className="text-sm font-medium text-fg">Response mode</p>
          <div role="radiogroup" aria-label="Response mode" className="clay-well mt-3 grid grid-cols-3 gap-1 rounded-full p-1.5 sm:max-w-md">
            {modes.map((m) => {
              const on = s.mode === m;
              return (
                <button
                  key={m}
                  role="radio"
                  aria-checked={on}
                  onClick={() => chooseMode(m)}
                  className={cn("h-10 rounded-full text-sm transition-colors", on ? "clay-accent font-medium" : "text-muted hover:text-fg")}
                >
                  {modeInfo[m].label}
                </button>
              );
            })}
          </div>
          <p className="mt-3 text-sm text-muted">{modeInfo[s.mode].blurb}</p>
        </div>
        <dl className="grid grid-cols-3 gap-2 lg:w-[420px]">
          <Summary label="Awaiting you" value={s.pending.length} tone={s.pending.length ? "text-high" : "text-fg"} />
          <Summary label="Blocked now" value={s.blocks.length} tone="text-brand-light" />
          <Summary label="AI review" value={flagged} tone="text-fg" />
        </dl>
      </section>

      <div className="grid gap-4 xl:grid-cols-2">
        {/* pending */}
        <Widget title="Awaiting your approval" hint="Blocks the safety rules held back for a human">
          {s.pending.length === 0 ? (
            <Empty>Nothing is waiting. Held blocks appear here.</Empty>
          ) : (
            <ul className="space-y-3">
              {s.pending.map((p) => (
                <li key={p.id} className="clay-raised rounded-[20px] p-4 sm:p-5">
                  <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
                    <div className="min-w-0">
                      <p className="flex items-center gap-2 text-[11px] font-medium tracking-wide text-high uppercase">
                        <span className="size-1.5 rounded-full bg-high" />
                        Held · {ago(p.created_at, s.now) || clock(p.created_at, live, false)}
                      </p>
                      <p className="mt-1.5 font-mono text-lg text-fg">{p.ip}</p>
                      <p className="mt-0.5 text-xs text-subtle">
                        {ruleInfo[p.trigger].name} · block for {Math.round(p.ttl_seconds / 60)} min
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => run(`Rejected block for ${p.ip}`, () => commands.reject(p.id))} className="clay-raised h-10 rounded-full px-4 text-sm text-muted hover:text-fg">
                        Reject
                      </button>
                      <button onClick={() => run(`Blocked ${p.ip} for ${Math.round(p.ttl_seconds / 60)} min`, () => commands.approve(p.id))} className="clay-accent h-10 rounded-full px-5 text-sm font-medium">
                        Approve block
                      </button>
                    </div>
                  </div>
                  <p className="clay-well mt-4 rounded-2xl px-4 py-3 text-sm leading-relaxed text-muted">{p.held_because}.</p>
                </li>
              ))}
            </ul>
          )}
        </Widget>

        {/* active blocks */}
        <Widget title="Active blocks" hint="Enforced at the router; each one expires on its own">
          {s.blocks.length === 0 ? (
            <Empty>No IPs are blocked right now.</Empty>
          ) : (
            <ul className="space-y-2.5">
              {s.blocks.map((b) => {
                const left = s.now !== null && b.expires_ms ? (b.expires_ms - s.now) / 1000 : b.enforcer_expires_in;
                const pct = Math.max(0, Math.min(1, left / b.ttl_seconds));
                const ending = pct < 0.25;
                return (
                  <li key={b.ip} className="clay-raised rounded-[20px] px-4 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="min-w-0 flex-1">
                        <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                          <span className="font-mono text-sm text-fg">{b.ip}</span>
                          <Status tone={b.enforced ? "ok" : "warn"}>{b.enforced ? "Enforced" : "Waiting for router"}</Status>
                          {b.review_flagged && <Status tone="brand">AI suggests review</Status>}
                        </p>
                        <p className="mt-1 text-xs text-subtle">
                          {b.source === "auto" ? "Blocked by the agent" : "Approved by an operator"} · {Math.round(b.ttl_seconds / 60)} min block
                        </p>
                      </div>
                      <span className={cn("shrink-0 font-mono text-sm tabular-nums", ending ? "text-high" : "text-muted")}>{countdown(left)}</span>
                      <button onClick={() => run(`Unblocked ${b.ip}`, () => commands.unblock(b.ip))} className="clay-raised h-9 shrink-0 rounded-full px-3.5 text-xs text-muted hover:text-fg">
                        Unblock
                      </button>
                    </div>
                    <div className="clay-well mt-3 h-1.5 overflow-hidden rounded-full">
                      <div
                        className={cn("h-full rounded-full transition-[width] duration-1000 ease-linear", ending ? "bg-high" : "bg-brand")}
                        style={{ width: `${pct * 100}%` }}
                      />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Widget>
      </div>

      <div className="grid gap-4 xl:grid-cols-[2fr_3fr]">
        <Blacklist list={s.blacklist} />

        <Widget title="Action timeline" hint="Every decision the response engine made, newest first">
          <ol className="relative">
            <span aria-hidden className="absolute top-2 bottom-2 left-[83px] w-px bg-white/[0.07] sm:left-[95px]" />
            {s.actions.slice(0, 10).map((a) => (
              <li key={a.id} className="relative grid grid-cols-[64px_24px_1fr] items-start gap-2 py-2 sm:grid-cols-[76px_24px_1fr]">
                <span className="pt-0.5 font-mono text-xs text-subtle tabular-nums">{clock(a.at, live)}</span>
                <span className="flex justify-center pt-1.5">
                  <span className={cn("size-2.5 rounded-full ring-4 ring-[#18191d]", toneDot[eventInfo[a.event].tone])} />
                </span>
                <p className="min-w-0 text-sm text-fg">
                  {eventInfo[a.event].label}
                  {a.ip && <span className="ml-2 font-mono text-xs text-muted">{a.ip}</span>}
                  {a.why && <span className="block truncate text-xs text-subtle">{a.why}</span>}
                </p>
              </li>
            ))}
          </ol>
        </Widget>
      </div>

      {confirmAuto && (
        <ConfirmDialog
          title="Let the agent block on its own?"
          body="In Auto mode the agent blocks attackers without asking, within the safety rules. Declared assets and medium signals are still held for you."
          confirm="Switch to Auto"
          onCancel={() => setConfirmAuto(false)}
          onConfirm={() => {
            setConfirmAuto(false);
            run("Switched to Auto mode", () => commands.setMode("auto"));
          }}
        />
      )}
    </div>
  );
}

function ConfirmDialog({ title, body, confirm, onCancel, onConfirm }: { title: string; body: string; confirm: string; onCancel: () => void; onConfirm: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onCancel]);
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-black/60 p-4" onClick={onCancel}>
      <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" className="clay w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
        <h2 id="confirm-title" className="text-lg font-medium text-fg">
          {title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">{body}</p>
        <div className="mt-6 flex justify-end gap-2">
          <button autoFocus onClick={onCancel} className="clay-raised h-10 rounded-full px-4 text-sm text-muted hover:text-fg">
            Cancel
          </button>
          <button onClick={onConfirm} className="clay-accent h-10 rounded-full px-5 text-sm font-medium">
            {confirm}
          </button>
        </div>
      </div>
    </div>
  );
}

function Blacklist({ list }: { list: string[] }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  return (
    <Widget title="Blacklist" hint="Permanent blocks that never expire">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const snap = snapshot();
          const entry = value.trim();
          const err = commands.addBlacklist(value);
          setError(err);
          if (!err) {
            setValue("");
            toast(`Added ${entry} to the blacklist`, () => restore(snap, `blacklist ${entry}`));
          }
        }}
        className="clay-well flex gap-1.5 rounded-full p-1.5 focus-within:shadow-[inset_0_0_0_1.5px_rgb(91_124_250/0.6)]"
      >
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="IP or CIDR, e.g. 203.0.113.7"
          aria-label="IP or CIDR to blacklist"
          className="h-10 min-w-0 flex-1 bg-transparent px-4 font-mono text-sm text-fg outline-none placeholder:font-sans placeholder:text-subtle"
        />
        <button type="submit" className="clay-accent h-10 shrink-0 rounded-full px-5 text-sm font-medium">
          Add
        </button>
      </form>
      {error && <p className="mt-2 px-2 text-xs text-critical">{error}</p>}
      <ul className="mt-4 flex flex-wrap gap-2">
        {list.map((ip) => (
          <li key={ip} className="clay-raised flex items-center gap-1 rounded-full py-1 pr-1 pl-4">
            <span className="font-mono text-sm text-fg">{ip}</span>
            <button
              onClick={() => run(`Removed ${ip} from the blacklist`, () => commands.removeBlacklist(ip))}
              className="rounded-full px-2.5 py-1 text-xs text-subtle hover:bg-white/[0.06] hover:text-fg"
              aria-label={`Remove ${ip} from the blacklist`}
            >
              Remove
            </button>
          </li>
        ))}
        {list.length === 0 && (
          <li className="w-full">
            <Empty>The blacklist is empty.</Empty>
          </li>
        )}
      </ul>
    </Widget>
  );
}

function Summary({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className="clay-raised rounded-2xl px-4 py-3.5">
      <dt className="text-xs text-subtle">{label}</dt>
      <dd className={cn("mt-1 text-3xl font-extralight tabular-nums", tone)}>{value}</dd>
    </div>
  );
}

function Status({ tone, children }: { tone: "ok" | "warn" | "brand"; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-xs",
        tone === "ok" && "text-ok",
        tone === "warn" && "text-high",
        tone === "brand" && "text-brand-light",
      )}
    >
      <span className="size-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="py-8 text-center text-sm text-subtle">{children}</p>;
}
