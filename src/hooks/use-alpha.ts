"use client";

import { useSyncExternalStore } from "react";
import {
  incomingPool,
  initialState,
  evt,
  inc,
  type Action,
  type ActionEvent,
  type AlphaState,
  type Block,
  type Mode,
} from "@/data/alpha";

/**
 * Client store for Alpha Shield state.
 *
 * Today it replays the sample state and simulates a live agent (cycle heartbeat,
 * new alerts, block countdowns). To go live, replace `tick()` with a poll of
 * `GET /api/state` every 2–3 s and send the commands below to `POST /api/command`.
 */
export type LiveBlock = Block & { expires_ms?: number };
export type LiveState = Omit<AlphaState, "blocks"> & { blocks: LiveBlock[]; now: number | null };

const serverState: LiveState = { ...initialState, now: null };
let state: LiveState = serverState;
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | null = null;
let ticks = 0;
let poolIndex = 0;
let actionSeq = 100;

function set(next: Partial<LiveState>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

const iso = (ms: number) => new Date(ms).toISOString();

/** Move the sample timestamps so the most recent cycle is "now". */
function rebase(now: number): LiveState {
  const offset = now - Date.parse(initialState.watch.last_cycle_end);
  const shift = (t: string) => iso(Date.parse(t) + offset);
  return {
    ...initialState,
    now,
    watch: { ...initialState.watch, last_cycle_end: iso(now) },
    alerts: initialState.alerts.map((a) => ({ ...a, alerted_at: shift(a.alerted_at), observed_at: shift(a.observed_at) })),
    pending: initialState.pending.map((p) => ({ ...p, created_at: shift(p.created_at) })),
    blocks: initialState.blocks.map((b) => ({ ...b, expires_at: shift(b.expires_at), expires_ms: now + b.enforcer_expires_in * 1000 })),
    actions: initialState.actions.map((a) => ({ ...a, at: shift(a.at) })),
    attackers: initialState.attackers.map((a) => ({ ...a, first_seen: shift(a.first_seen), last_seen: shift(a.last_seen) })),
  };
}

function act(event: ActionEvent, ip?: string, why?: string): Action {
  return { id: `live-${actionSeq++}`, at: iso(Date.now()), event, ip, why };
}

function tick() {
  const now = Date.now();
  ticks++;
  const next: Partial<LiveState> = { now };
  let actions = state.actions;
  let blocks = state.blocks;

  // agent cycle heartbeat
  if (ticks % state.watch.cycle_seconds === 0) {
    next.watch = { ...state.watch, last_cycle_end: iso(now) };
    next.kpis = { ...state.kpis, router_drops: state.kpis.router_drops + 3 + (ticks % 7) };
  }

  // expire blocks
  const expired = blocks.filter((b) => b.expires_ms !== undefined && b.expires_ms <= now);
  if (expired.length) {
    blocks = blocks.filter((b) => !expired.includes(b));
    actions = [...expired.map((b) => act("block_expired", b.ip)), ...actions];
  }

  // a new detection every ~11 s
  if (ticks % 11 === 0) {
    const t = incomingPool[poolIndex++ % incomingPool.length];
    const seq = 1000 + ticks;
    const alert = { ...t, alerted_at: iso(now), observed_at: iso(now - 2500), incident_id: inc(t.rule_id, seq), evidence_id: evt(seq) };
    const kpis = { ...(next.kpis ?? state.kpis), alerts: state.kpis.alerts + 1, incidents: state.kpis.incidents + 1 };
    const wantsBlock = t.response?.outcome === "blocked" || t.response?.outcome === "pending";
    let pending = state.pending;
    if (wantsBlock) {
      const held = t.response?.outcome === "pending" || state.mode === "approve";
      if (state.mode === "dry-run") {
        actions = [act("would_block", t.src_ip, "dry-run mode"), ...actions];
      } else if (held) {
        pending = [
          {
            id: `pend-${seq}`,
            ip: t.src_ip,
            ttl_seconds: 900,
            held_because: state.mode === "approve" ? "approve mode: every block needs a human" : `${t.asset_ids[0]} is a declared asset`,
            trigger: t.rule_id,
            incident_id: alert.incident_id,
            created_at: iso(now),
          },
          ...pending,
        ];
        actions = [act("pending_approval", t.src_ip), ...actions];
      } else if (!blocks.some((b) => b.ip === t.src_ip)) {
        blocks = [
          { ip: t.src_ip, expires_at: iso(now + 900_000), ttl_seconds: 900, source: "auto", incident_id: alert.incident_id, enforced: true, enforcer_expires_in: 900, expires_ms: now + 900_000 },
          ...blocks,
        ];
        actions = [act("enforcer_applied", t.src_ip), act("block_requested", t.src_ip), ...actions];
      }
    }
    next.alerts = [alert, ...state.alerts].slice(0, 100);
    next.pending = pending;
    next.kpis = { ...kpis, pending: pending.length, blocked: blocks.length };
  }

  next.blocks = blocks;
  next.actions = actions.slice(0, 60);
  if (!next.kpis && blocks.length !== state.kpis.blocked) next.kpis = { ...state.kpis, blocked: blocks.length };
  set(next);
}

function subscribe(l: () => void) {
  listeners.add(l);
  if (!timer && typeof window !== "undefined") {
    if (state.now === null) queueMicrotask(() => set(rebase(Date.now())));
    timer = setInterval(tick, 1000);
  }
  return () => {
    listeners.delete(l);
    if (listeners.size === 0 && timer) {
      clearInterval(timer);
      timer = null;
    }
  };
}

export function useAlpha() {
  return useSyncExternalStore(subscribe, () => state, () => serverState);
}

/* ---------------- undo support ---------------- */

type Snapshot = Pick<LiveState, "mode" | "pending" | "blocks" | "blacklist" | "attackers"> & { kpiPending: number; kpiBlocked: number };

/** Capture what an operator command can change, so a toast can undo it. */
export function snapshot(): Snapshot {
  return {
    mode: state.mode,
    pending: state.pending,
    blocks: state.blocks,
    blacklist: state.blacklist,
    attackers: state.attackers,
    kpiPending: state.kpis.pending,
    kpiBlocked: state.kpis.blocked,
  };
}

export function restore(snap: Snapshot, label: string) {
  const { kpiPending, kpiBlocked, ...rest } = snap;
  set({
    ...rest,
    kpis: { ...state.kpis, pending: kpiPending, blocked: kpiBlocked },
    actions: [act("undone", undefined, label), ...state.actions],
  });
}

/* ---------------- operator commands (POST /api/command) ---------------- */

export const commands = {
  setMode(mode: Mode) {
    if (mode === state.mode) return;
    set({ mode, actions: [act("mode_changed", undefined, `${state.mode} → ${mode}`), ...state.actions] });
  },
  approve(id: string) {
    const p = state.pending.find((x) => x.id === id);
    if (!p) return;
    const now = Date.now();
    const pending = state.pending.filter((x) => x.id !== id);
    const blocks: LiveBlock[] = [
      { ip: p.ip, expires_at: iso(now + p.ttl_seconds * 1000), ttl_seconds: p.ttl_seconds, source: "operator", incident_id: p.incident_id, enforced: true, enforcer_expires_in: p.ttl_seconds, expires_ms: now + p.ttl_seconds * 1000 },
      ...state.blocks.filter((b) => b.ip !== p.ip),
    ];
    set({
      pending,
      blocks,
      kpis: { ...state.kpis, pending: pending.length, blocked: blocks.length },
      attackers: state.attackers.map((a) => (a.ip === p.ip ? { ...a, status: "blocked", block_count: a.block_count + 1 } : a)),
      actions: [act("enforcer_applied", p.ip), act("block_requested", p.ip, "approved by operator"), ...state.actions],
    });
  },
  reject(id: string) {
    const p = state.pending.find((x) => x.id === id);
    if (!p) return;
    const pending = state.pending.filter((x) => x.id !== id);
    set({
      pending,
      kpis: { ...state.kpis, pending: pending.length },
      attackers: state.attackers.map((a) => (a.ip === p.ip ? { ...a, status: "watching" } : a)),
      actions: [act("rejected", p.ip, "rejected by operator"), ...state.actions],
    });
  },
  unblock(ip: string) {
    const blocks = state.blocks.filter((b) => b.ip !== ip);
    set({
      blocks,
      kpis: { ...state.kpis, blocked: blocks.length },
      attackers: state.attackers.map((a) => (a.ip === ip ? { ...a, status: "watching" } : a)),
      actions: [act("unblock_requested", ip, "by operator"), ...state.actions],
    });
  },
  addBlacklist(entry: string): string | null {
    const v = entry.trim();
    const ipv4 = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}(\/([12]?\d|3[0-2]))?$/;
    if (!ipv4.test(v)) {
      set({ actions: [act("command_rejected", undefined, "blacklist entry is not an IPv4 address or CIDR"), ...state.actions] });
      return "Enter an IPv4 address or CIDR, for example 203.0.113.7 or 45.155.205.0/24.";
    }
    if (state.blacklist.includes(v)) return "Already on the blacklist.";
    set({ blacklist: [v, ...state.blacklist] });
    return null;
  },
  removeBlacklist(entry: string) {
    set({ blacklist: state.blacklist.filter((x) => x !== entry) });
  },
};

/* ---------------- time display ---------------- */

/** Local time once the client is live; UTC during server render (no hydration mismatch). */
export function clock(isoTime: string, live: boolean, withSeconds = true) {
  return new Date(isoTime).toLocaleTimeString("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    second: withSeconds ? "2-digit" : undefined,
    timeZone: live ? undefined : "UTC",
  });
}

export function ago(isoTime: string, now: number | null) {
  if (now === null) return "";
  const s = Math.max(0, Math.round((now - Date.parse(isoTime)) / 1000));
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  return `${Math.floor(s / 3600)}h ago`;
}

export function countdown(seconds: number) {
  const s = Math.max(0, Math.round(seconds));
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, "0")}`;
}
