"use client";

import { useEffect, useState } from "react";
import { AgentStatus } from "@/components/alpha/live";
import { Empty, Kpi, KpiStrip, PageTitle, Widget } from "@/components/alpha/ui";
import { Dots, Ring, SplitBar } from "@/components/alpha/viz";
import { eventInfo, modeInfo, ruleInfo, type ActionEvent, type Mode } from "@/data/alpha";
import { ago, clock, commands, countdown, restore, snapshot, useAlpha } from "@/hooks/use-alpha";
import { toast } from "@/hooks/use-ui";
import { palette } from "@/lib/palette";
import { cn } from "@/lib/utils";

/* bone = the agent acting, amber = waiting on a person, green = confirmed, red only for failures. */
const toneColor = { brand: palette.fg, ok: palette.ok, warn: palette.wait, bad: palette.threat, muted: palette.faint } as const;
const toneLabel = { brand: "Agent acted", ok: "Confirmed", warn: "Waited for you", bad: "Failed", muted: "Recorded" } as const;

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

  // decisions by kind, for the strip above the timeline
  const byTone = (Object.keys(toneColor) as (keyof typeof toneColor)[]).map((t) => ({
    label: toneLabel[t],
    value: s.actions.filter((a) => eventInfo[a.event as ActionEvent].tone === t).length,
    color: toneColor[t],
  }));

  return (
    <div className="mx-auto max-w-[1600px] space-y-5">
      <PageTitle title="Response" description="How the agent acts on detections, and where a human decides.">
        <AgentStatus />
      </PageTitle>

      <KpiStrip>
        <Kpi label="Awaiting you" value={s.pending.length} tone={s.pending.length ? "warn" : undefined} hint="held by the safety rules" figure={<Dots items={s.pending.map(() => palette.wait)} size={12} />} />
        <Kpi
          label="Blocked now"
          value={s.blocks.length}
          tone="ok"
          hint="each one expires on its own"
          figure={
            <div className="flex gap-2">
              {s.blocks.slice(0, 6).map((b) => {
                const left = s.now !== null && b.expires_ms ? (b.expires_ms - s.now) / 1000 : b.enforcer_expires_in;
                return <Ring key={b.ip} pct={left / b.ttl_seconds} size={26} stroke={2.5} color={palette.ok} />;
              })}
            </div>
          }
        />
        <Kpi label="AI suggests review" value={flagged} hint="blocks the AI would look at again" figure={<Dots items={s.blocks.map((b) => (b.review_flagged ? palette.fg : palette.raise))} size={12} />} />
        <Kpi label="Blacklisted" value={s.blacklist.length} hint="permanent, never expire" figure={<Dots items={s.blacklist.map(() => palette.threat)} size={12} />} />
      </KpiStrip>

      {/* mode */}
      <section className="panel overflow-hidden">
        <div className="p-5 sm:p-6">
          <p className="eyebrow">Response mode</p>
          <div role="radiogroup" aria-label="Response mode" className="mt-4 grid grid-cols-3 border-y border-line sm:max-w-xl">
            {modes.map((m, i) => {
              const on = s.mode === m;
              return (
                <button
                  key={m}
                  role="radio"
                  aria-checked={on}
                  onClick={() => chooseMode(m)}
                  className={cn("relative py-3.5 text-left transition-colors", i > 0 && "border-l border-line pl-4", on ? "text-fg" : "text-faint hover:text-muted")}
                >
                  <span className="font-mono text-[11.5px]">0{i + 1}</span>
                  <span className="mt-0.5 block text-[18px] font-bold tracking-[-0.025em]">{modeInfo[m].label}</span>
                  <span className={cn("absolute inset-x-0 -bottom-px h-[2px] origin-left bg-fg transition-transform duration-500", on ? "scale-x-100" : "scale-x-0")} />
                </button>
              );
            })}
          </div>
          <p key={s.mode} className="swap mt-4 text-[14px] text-muted">
            {modeInfo[s.mode].blurb}
          </p>
        </div>
      </section>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 xl:grid-cols-2">
        {/* pending */}
        <Widget title="Awaiting your approval" hint="Blocks the safety rules held back for a human">
          {s.pending.length === 0 ? (
            <Empty>Nothing is waiting. Held blocks appear here.</Empty>
          ) : (
            <ul className="space-y-3">
              {s.pending.map((p) => (
                <li key={p.id} className="swap relative overflow-hidden rounded-[10px] border border-line bg-bg p-4 sm:p-5">
                  <span className="absolute inset-y-0 left-0 w-[3px] bg-wait" />
                  <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-3">
                    <div className="min-w-0">
                      <p className="font-mono text-[11.5px] text-wait">held · {ago(p.created_at, s.now) || clock(p.created_at, live, false)}</p>
                      <p className="mt-1.5 font-mono text-[19px] text-fg">{p.ip}</p>
                      <p className="mt-0.5 text-[12.5px] text-subtle">
                        {ruleInfo[p.trigger].name} · block for {Math.round(p.ttl_seconds / 60)} min
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button onClick={() => run(`Rejected block for ${p.ip}`, () => commands.reject(p.id))} className="h-9 rounded-full border border-line-strong px-4 text-[13px] text-muted hover:border-faint hover:text-fg">
                        Reject
                      </button>
                      <button onClick={() => run(`Blocked ${p.ip} for ${Math.round(p.ttl_seconds / 60)} min`, () => commands.approve(p.id))} className="h-9 rounded-full bg-fg px-4 text-[13px] font-semibold text-bg hover:bg-white">
                        Approve block
                      </button>
                    </div>
                  </div>
                  <p className="mt-4 border-t border-line pt-3 text-[13.5px] leading-relaxed text-muted">
                    <span className="text-subtle">Why it waited: </span>
                    {p.held_because}.
                  </p>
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
            <ul className="divide-y divide-line">
              {s.blocks.map((b) => {
                const left = s.now !== null && b.expires_ms ? (b.expires_ms - s.now) / 1000 : b.enforcer_expires_in;
                const pct = Math.max(0, Math.min(1, left / b.ttl_seconds));
                const ending = pct < 0.25;
                return (
                  <li key={b.ip} className="flex items-center gap-4 py-3.5 first:pt-0 last:pb-0">
                    <Ring pct={pct} size={46} stroke={3} color={ending ? palette.wait : palette.ok}>
                      <span className="font-mono text-[11px] text-muted num">{Math.round(pct * 100)}%</span>
                    </Ring>
                    <div className="min-w-0 flex-1">
                      <p className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="font-mono text-[13.5px] text-fg">{b.ip}</span>
                        <Status tone={b.enforced ? "ok" : "warn"}>{b.enforced ? "Enforced" : "Waiting for router"}</Status>
                        {b.review_flagged && <Status tone="brand">AI suggests review</Status>}
                      </p>
                      <p className="mt-1 text-[12px] text-subtle">
                        {b.source === "auto" ? "Blocked by the agent" : "Approved by an operator"} · {Math.round(b.ttl_seconds / 60)} min block
                      </p>
                    </div>
                    <span className={cn("shrink-0 font-mono text-[14px] num", ending ? "text-wait" : "text-muted")}>{countdown(left)}</span>
                    <button onClick={() => run(`Unblocked ${b.ip}`, () => commands.unblock(b.ip))} className="h-8 shrink-0 rounded-full border border-line-strong px-3 text-[12px] text-muted hover:border-faint hover:text-fg">
                      Unblock
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </Widget>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 xl:grid-cols-[2fr_3fr]">
        <Blacklist list={s.blacklist} />

        <Widget title="Action timeline" hint="Every decision the response engine made, newest first">
          <SplitBar parts={byTone} height={8} />
          <ul className="mt-3 mb-5 flex flex-wrap gap-x-5 gap-y-1.5 text-[11.5px]">
            {byTone.map((t) => (
              <li key={t.label} className="flex items-center gap-1.5 text-muted">
                <span className="size-2 rounded-[2px]" style={{ background: t.color }} />
                {t.label}
                <span className="text-fg num">{t.value}</span>
              </li>
            ))}
          </ul>
          <ol className="relative">
            <span aria-hidden className="absolute top-2 bottom-2 left-[83px] w-px bg-line sm:left-[95px]" />
            {s.actions.slice(0, 10).map((a) => (
              <li key={a.id} className="relative grid grid-cols-[64px_24px_1fr] items-start gap-2 py-2 sm:grid-cols-[76px_24px_1fr]">
                <span className="pt-0.5 font-mono text-[12px] text-subtle num">{clock(a.at, live)}</span>
                <span className="flex justify-center pt-1.5">
                  <span className="size-2.5 rounded-full ring-4 ring-surface" style={{ background: toneColor[eventInfo[a.event].tone] }} />
                </span>
                <p className="min-w-0 text-[13.5px] text-fg">
                  {eventInfo[a.event].label}
                  {a.ip && <span className="ml-2 font-mono text-[12px] text-muted">{a.ip}</span>}
                  {a.why && <span className="block truncate text-[12px] text-subtle">{a.why}</span>}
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
    <div className="fixed inset-0 z-[70] grid place-items-center bg-black/70 p-4" onClick={onCancel}>
      <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" className="panel swap w-full max-w-md p-6" onClick={(e) => e.stopPropagation()}>
        <h2 id="confirm-title" className="text-[19px] font-bold tracking-[-0.02em] text-fg">
          {title}
        </h2>
        <p className="mt-2 text-[14px] leading-relaxed text-muted">{body}</p>
        <div className="mt-6 flex justify-end gap-2">
          <button autoFocus onClick={onCancel} className="h-10 rounded-full border border-line-strong px-4 text-[13.5px] text-muted hover:text-fg">
            Cancel
          </button>
          <button onClick={onConfirm} className="h-10 rounded-full bg-fg px-5 text-[13.5px] font-semibold text-bg hover:bg-white">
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
        className="flex gap-1.5 rounded-full border border-line bg-bg p-1 focus-within:border-faint"
      >
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="IP or CIDR, e.g. 203.0.113.7"
          aria-label="IP or CIDR to blacklist"
          className="h-9 min-w-0 flex-1 bg-transparent px-4 font-mono text-[13px] text-fg outline-none placeholder:font-sans placeholder:text-subtle"
        />
        <button type="submit" className="h-9 shrink-0 rounded-full bg-fg px-5 text-[13px] font-semibold text-bg hover:bg-white">
          Add
        </button>
      </form>
      {error && <p className="mt-2 px-2 text-[12px] text-threat">{error}</p>}
      <ul className="mt-4 divide-y divide-line border-y border-line">
        {list.map((ip) => (
          <li key={ip} className="flex items-center gap-3 py-2.5">
            <span className="size-1.5 rounded-full bg-threat" />
            <span className="flex-1 font-mono text-[13px] text-fg">{ip}</span>
            <span className="font-mono text-[11.5px] text-faint">never expires</span>
            <button onClick={() => run(`Removed ${ip} from the blacklist`, () => commands.removeBlacklist(ip))} className="rounded-full px-2.5 py-1 text-[12px] text-subtle hover:bg-surface-2 hover:text-fg" aria-label={`Remove ${ip} from the blacklist`}>
              Remove
            </button>
          </li>
        ))}
        {list.length === 0 && (
          <li>
            <Empty>The blacklist is empty.</Empty>
          </li>
        )}
      </ul>
    </Widget>
  );
}

function Status({ tone, children }: { tone: "ok" | "warn" | "brand"; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 text-[11.5px]", tone === "ok" && "text-ok", tone === "warn" && "text-wait", tone === "brand" && "text-fg")}>
      <span className="size-1.5 rounded-full bg-current" />
      {children}
    </span>
  );
}
