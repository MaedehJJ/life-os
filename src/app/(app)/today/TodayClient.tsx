"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Glyph } from "@/components/glyphs";
import { send, uid } from "@/lib/sync";
import { fmtHours, longDate, nowHours } from "@/lib/dates";
import type { GoalProgress } from "@/lib/data";

type Block = { id: number; start: number; end: number; label: string; category: string; goalKey: string | null };
type LogRow = { id: number | null; goalId: number; value: number; meta: Record<string, unknown> | null; clientId: string | null; createdAt: string };
type OneOff = { id: number; title: string; done: boolean };

const CAT: Record<string, { col: string; name: string }> = {
  work: { col: "#3e6b4f", name: "Work" },
  growth: { col: "#6f8f3a", name: "Growth" },
  health: { col: "#d9583b", name: "Health" },
  creative: { col: "#e3a72f", name: "Creativity" },
  together: { col: "#d17a8c", name: "Together" },
  dutch: { col: "#2f4f8f", name: "Dutch" },
  rest: { col: "#b9c4a6", name: "Rest" },
};

/** Short tile labels for the seeded goals; any other goal uses its title. */
const SHORT: Record<string, string> = { gym: "Gym", run: "Run", roadmap: "Roadmap", curiosity: "Curiosity box", creative: "Creative block", datenight: "Date night", dutch: "Dutch", duolingo: "Duolingo" };
const label = (g: GoalProgress) => (g.key && SHORT[g.key]) || g.title;

const range = (g: GoalProgress) => {
  const h = g.unit === "min";
  const f = (n: number | null) => (n == null ? "" : h ? String(+(n / 60).toFixed(1)) : String(n));
  const t = g.max != null && g.max !== g.min ? `${f(g.min)}–${f(g.max)}` : f(g.min);
  return { cur: h ? +(g.value / 60).toFixed(1) : g.value, target: t, unit: h ? "h" : "" };
};

const describe = (g: GoalProgress | undefined, l: LogRow) => {
  if (!g) return "Logged";
  if (g.key === "run") {
    const min = Number(l.meta?.minutes);
    return `Run ${l.value} km${Number.isFinite(min) && min ? ` · ${min} min` : ""}`;
  }
  if (g.unit === "min") return `${g.title} · ${l.value} min`;
  return g.title;
};

export default function TodayClient(props: {
  name: string; day: string; goals: GoalProgress[]; blocks: Block[]; logs: LogRow[]; oneOffs: OneOff[]; autoLog: string | null;
  /** Server-rendered, streamed in: today's events from the connected calendar. */
  calendar?: React.ReactNode;
  /** Server-rendered, streamed in: open tasks from the Inbox (email digest). */
  inbox?: React.ReactNode;
  /** Today's training session: the first thing under the hero, since it decides the morning. */
  training?: React.ReactNode;
  sprint: { key: string; title: string; order: number } | null; nonNegotiables: string[];
  dutchStage: { key: string; title: string; n: number } | null;
}) {
  const router = useRouter();
  const [goals, setGoals] = useState(props.goals);
  const [logs, setLogs] = useState(props.logs);
  const [oneOffs, setOneOffs] = useState(props.oneOffs);
  const [now, setNow] = useState<number | null>(null);
  const [sheet, setSheet] = useState<null | { key: string; kind: "run" | "minutes" }>(null);
  /** Log a goal the way its logKind says: one tap, or open the run/minutes sheet. */
  const tap = (g: GoalProgress) => {
    if (!g.key) return;
    if (g.logKind === "run" || g.logKind === "minutes") setSheet({ key: g.key, kind: g.logKind });
    else log(g.key, g.tapValue ?? 1);
  };

  useEffect(() => { setGoals(props.goals); setLogs(props.logs); setOneOffs(props.oneOffs); }, [props.goals, props.logs, props.oneOffs]);
  useEffect(() => {
    const tick = () => setNow(nowHours());
    tick();
    const t = setInterval(tick, 60_000);
    return () => clearInterval(t);
  }, []);

  const byKey = useMemo(() => new Map(goals.filter((g) => g.key).map((g) => [g.key!, g])), [goals]);
  const byId = useMemo(() => new Map(goals.map((g) => [g.id, g])), [goals]);
  const loggedToday = (key: string) => { const g = byKey.get(key); return !!g && logs.some((l) => l.goalId === g.id); };

  const bump = (goalId: number, delta: number) =>
    setGoals((gs) => gs.map((g) => (g.id === goalId ? { ...g, value: Math.max(0, g.value + delta) } : g)));

  const log = useCallback(async (key: string, value = 1, meta: Record<string, unknown> | null = null) => {
    const g = byKey.get(key);
    if (!g) return;
    const clientId = uid();
    setLogs((ls) => [...ls, { id: null, goalId: g.id, value, meta, clientId, createdAt: new Date().toISOString() }]);
    bump(g.id, g.unit === "min" ? value : 1);
    if ("vibrate" in navigator) navigator.vibrate?.(12);
    const ok = await send({ method: "POST", url: "/api/logs", body: { goalKey: key, value, meta, clientId, day: props.day } });
    if (ok) router.refresh();
  }, [byKey, props.day, router]);

  const undo = async (l: LogRow) => {
    const g = byId.get(l.goalId);
    setLogs((ls) => ls.filter((x) => x !== l));
    if (g) bump(g.id, g.unit === "min" ? -l.value : -1);
    const ok = await send({ method: "DELETE", url: `/api/logs/${l.clientId ?? l.id}` });
    if (ok) router.refresh();
  };

  const toggleItem = async (it: OneOff) => {
    setOneOffs((xs) => xs.map((x) => (x.id === it.id ? { ...x, done: !x.done } : x)));
    await send({ method: "PATCH", url: `/api/items/${it.id}`, body: { done: !it.done } });
  };

  const [y, m] = props.day.split("-").map(Number);
  const toggleCheck = async (g: GoalProgress) => {
    const done = g.value === 0;
    bump(g.id, done ? 1 : -g.value);
    await send({ method: "PUT", url: "/api/checks", body: { goalKey: g.key, year: y, month: m, done } });
  };

  // Home-screen shortcuts: /today?log=run opens the sheet; ?log=gym logs once, then cleans the URL.
  useEffect(() => {
    if (!props.autoLog) return;
    router.replace("/today");
    const g = byKey.get(props.autoLog);
    if (g?.logKind) tap(g);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.autoLog]);

  const current = now == null ? null : props.blocks.find((b) => now >= b.start && now < b.end) ?? null;
  const nextBlock = now == null ? null : props.blocks.find((b) => b.start > now) ?? null;
  const checks = goals.filter((g) => g.type === "boolean" && g.period === "month");
  const tiles = goals.filter((g) => g.logKind && g.key);
  const hour = now ?? 9;
  const greet = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  return (
    <main>
      <section className="today-hero">
        <div className="wrap">
          <p className="eyebrow">{greet}, {props.name}</p>
          <h1>{longDate(props.day)}</h1>
          {props.nonNegotiables.length > 0 && (
            <p style={{ margin: "10px 0 0", color: "var(--onmoss2)", fontSize: 14 }}>
              <b style={{ color: "var(--gold)" }}>This week&apos;s three:</b> {props.nonNegotiables.join(" · ")}
            </p>
          )}
          {(current || nextBlock) && (
            <div className="nowcard">
              <span className="bar" />
              <div>
                <small>{current ? `Now · until ${fmtHours(current.end)}` : `Next · ${fmtHours(nextBlock!.start)}`}</small>
                <b>{(current ?? nextBlock)!.label}</b>
              </div>
            </div>
          )}
        </div>
      </section>

      {props.training}

      {tiles.length > 0 && (
        <section className="tsec">
          <div className="wrap">
            <h2>Log it</h2>
            <p className="hint">Tap to log. Numbers are this week so far.</p>
            <div className="quick">
              {tiles.map((g) => {
                const r = range(g), hit = loggedToday(g.key!);
                return (
                  <button
                    key={g.id}
                    className={`qt${hit ? " hit" : ""}`}
                    onClick={() => tap(g)}
                    aria-label={`Log ${label(g)}. This ${g.period}: ${r.cur} of ${r.target}${r.unit}`}
                  >
                    <span className="ic" style={{ background: g.areaColour }}><Glyph name={g.key!} /></span>
                    {hit && <span className="tick" aria-hidden="true">✓</span>}
                    <span style={{ width: "100%" }}>
                      <b>{label(g)}</b>
                      <small>{r.cur} / {r.target}{r.unit && ` ${r.unit}`}{g.together && <span className="tog" title={g.owner ? `${g.owner}'s goal, shared with you` : "Shared: both of your logs count"}>together</span>}</small>
                      <span className="tm" aria-hidden="true"><i style={{ width: `${Math.min(100, (g.value / (g.max ?? g.min ?? 1)) * 100)}%`, background: g.value >= (g.min ?? Infinity) ? "var(--gold)" : g.areaColour }} /></span>
                    </span>
                  </button>
                );
              })}
            </div>
            {props.sprint && byKey.has("roadmap") && (
              <p className="hint" style={{ margin: "12px 0 0" }}>Study minutes go to sprint {props.sprint.order}: <a href="/roadmap/ai">{props.sprint.title}</a></p>
            )}
            {props.dutchStage && byKey.has("dutch") && (
              <p className="hint" style={{ margin: "6px 0 0" }}>Dutch minutes go to stage {props.dutchStage.n}: <a href="/roadmap/dutch">{props.dutchStage.title}</a></p>
            )}
            {logs.length > 0 && (
              <ul className="loglist" aria-label="Logged today">
                {logs.map((l, i) => (
                  <li key={l.clientId ?? l.id ?? i}>
                    <span className="dot" style={{ background: byId.get(l.goalId)?.areaColour }} />
                    {describe(byId.get(l.goalId), l)}
                    <button onClick={() => undo(l)} aria-label={`Undo: ${describe(byId.get(l.goalId), l)}`}>×</button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      )}

      {tiles.length === 0 && (
        <section className="tsec">
          <div className="wrap"><p className="empty">Quick logging appears here once your goals are set up after the wheel-of-life session.</p></div>
        </section>
      )}

      <section className="tsec" style={{ paddingBottom: 32 }}>
        <div className="wrap tgrid">
          <div>
            <h2 style={{ fontSize: 24, marginBottom: 12 }}>The day</h2>
            {props.calendar}
            {props.blocks.length === 0 ? (
              <p className="empty">No schedule yet.</p>
            ) : (
              <ol className="day">
                {props.blocks.map((b) => {
                  const state = now == null ? "" : now >= b.end ? " past" : now >= b.start ? " now" : "";
                  const g = b.goalKey ? byKey.get(b.goalKey) : undefined;
                  const done = b.goalKey ? loggedToday(b.goalKey) : false;
                  return (
                    <li key={b.id} className={`blk${state}`} aria-current={state === " now" ? "time" : undefined}>
                      <time>{fmtHours(b.start)}</time>
                      <span className="cb" style={{ background: CAT[b.category]?.col ?? "var(--line)" }} />
                      <span className="lb">{b.label}<small>{fmtHours(b.start)}–{fmtHours(b.end)} · {CAT[b.category]?.name ?? b.category}</small></span>
                      {g?.logKind ? (
                        <button
                          className={`pill${done ? " on" : ""}`}
                          onClick={() => tap(g)}
                          aria-label={`Log ${label(g)}`}
                        >{done ? "Done ✓" : "Log"}</button>
                      ) : <span />}
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
          <div>
            <h2 style={{ fontSize: 24, marginBottom: 12 }}>This month</h2>
            <div className="card">
              {checks.map((g) => (
                <div key={g.id} className={`ln${g.value > 0 ? " done" : ""}`}>
                  <label className="lab"><input type="checkbox" className="ck" checked={g.value > 0} onChange={() => toggleCheck(g)} /><span>{g.title}</span></label>
                </div>
              ))}
              {oneOffs.length > 0 && <p className="oneoff">One-offs</p>}
              {oneOffs.map((it) => (
                <div key={it.id} className={`ln${it.done ? " done" : ""}`}>
                  <label className="lab"><input type="checkbox" className="ck" checked={it.done} onChange={() => toggleItem(it)} /><span>{it.title}</span></label>
                </div>
              ))}
              {checks.length === 0 && oneOffs.length === 0 && <p className="empty">Nothing planned for this month.</p>}
            </div>
            {props.inbox}
          </div>
        </div>
      </section>

      {sheet && (
        <LogSheet
          kind={sheet.kind}
          title={byKey.get(sheet.key) ? label(byKey.get(sheet.key)!) : ""}
          last={[...logs].reverse().find((l) => l.goalId === byKey.get(sheet.key)?.id) ?? null}
          onClose={() => setSheet(null)}
          onSave={(value, meta) => { log(sheet.key, value, meta); setSheet(null); }}
        />
      )}
    </main>
  );
}

function LogSheet({ kind, title, last, onClose, onSave }: {
  kind: "run" | "minutes"; title: string; last: LogRow | null;
  onClose: () => void; onSave: (value: number, meta: Record<string, unknown> | null) => void;
}) {
  const [km, setKm] = useState(last?.value ? String(last.value) : "3");
  const [min, setMin] = useState(last?.meta?.minutes ? String(last.meta.minutes) : "25");
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);
  const k = Number(km.replace(",", ".")), mi = Number(min.replace(",", "."));
  const pace = k > 0 && mi > 0 ? mi / k : null;
  const paceStr = pace ? `${Math.floor(pace)}:${String(Math.round((pace % 1) * 60)).padStart(2, "0")} min/km` : "";

  return (
    <div className="scrim" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-h" onClick={(e) => e.stopPropagation()}>
        <h3 id="sheet-h">{kind === "run" ? "Log a run" : title}</h3>
        {kind === "minutes" ? (
          <>
            <p>How many minutes?</p>
            <div className="presets">
              {[30, 45, 60, 90].map((n) => (
                <button key={n} className={`pill${n === 60 ? " on" : ""}`} onClick={() => onSave(n, null)}>{n} min</button>
              ))}
            </div>
            <div className="actions"><button className="btn" onClick={onClose}>Cancel</button></div>
          </>
        ) : (
          <form onSubmit={(e) => { e.preventDefault(); if (k > 0) onSave(Math.round(k * 100) / 100, mi > 0 ? { minutes: mi } : null); }}>
            <p>Distance and time. Saving takes one tap.</p>
            <div className="fields">
              <label>Kilometres<input inputMode="decimal" value={km} onChange={(e) => setKm(e.target.value)} autoFocus aria-label="Kilometres" /></label>
              <label>Minutes<input inputMode="decimal" value={min} onChange={(e) => setMin(e.target.value)} aria-label="Minutes" /></label>
            </div>
            <p className="pace">{paceStr && `Pace ${paceStr}`}{k >= 5 && mi > 0 && mi < 30 ? " · under 30 for 5 km!" : ""}</p>
            <div className="actions">
              <button type="button" className="btn" onClick={onClose}>Cancel</button>
              <button type="submit" className="btn primary">Save run</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
