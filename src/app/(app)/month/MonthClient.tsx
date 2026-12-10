"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { send, uid, onQueue } from "@/lib/sync";
import { monthRange } from "@/lib/dates";

type M = {
  month: number; name: string; quarter: number; how: string; gymTarget: number; videoTarget: number;
  pots: { buffer: number; invested: number; travel: number; japan: number }; total: number;
  gym: number; video: number; checks: Record<"meetup" | "post" | "budget", boolean>;
  actual: number | null; items: { id: number; title: string; done: boolean }[];
};
type Season = { quarter: number; colour: string };

const FIXED: [keyof M["checks"], string][] = [["meetup", "One tech meetup"], ["post", "One LinkedIn post"], ["budget", "Budget check-in on date night"]];
const eur = (n: number) => "€" + Math.round(n).toLocaleString("en-US");
const k2 = (n: number) => "€" + (Math.round(n / 100) / 10).toString() + "k";
/** Lower end of the gym range: 2–3/week ≈ 9–12 a month, 8–10 in the two holiday months. */
const gMin = (m: M) => (m.gymTarget === 10 ? 8 : 9);
const STARTING_SAVINGS = 5000; // "Savings today: ~€5k" (docs/context.md)

function progress(m: M) {
  let d = 0, t = 0;
  d += Math.min(m.gym, gMin(m)) / gMin(m); t += 1;
  if (m.videoTarget) { d += Math.min(m.video, m.videoTarget) / m.videoTarget; t += 1; }
  FIXED.forEach(([k]) => { t += 1; if (m.checks[k]) d += 1; });
  m.items.forEach((x) => { t += 1; if (x.done) d += 1; });
  t += 1; if (m.actual != null && m.actual >= m.total) d += 1;
  return t ? d / t : 0;
}

const Ring = ({ p }: { p: number }) => {
  const r = 13, c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 34 34" aria-hidden="true">
      <circle cx="17" cy="17" r={r} fill="none" stroke="rgba(29,36,22,.18)" strokeWidth="4" />
      {p > 0 && <circle cx="17" cy="17" r={r} fill="none" stroke="#1d2416" strokeWidth="4" strokeLinecap="round" strokeDasharray={`${(c * p).toFixed(1)} ${c.toFixed(1)}`} transform="rotate(-90 17 17)" />}
    </svg>
  );
};

export default function MonthClient(props: { year: number; today: string; months: M[]; seasons: Season[]; hasGoals: boolean }) {
  const router = useRouter();
  const [months, setMonths] = useState(props.months);
  const [queued, setQueued] = useState(0);
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");
  useEffect(() => setMonths(props.months), [props.months]);
  useEffect(() => onQueue(setQueued), []);

  const [ty, tm] = props.today.split("-").map(Number);
  const current = ty === props.year ? tm : ty < props.year ? 1 : 12;
  const scrolled = useRef(false);
  useEffect(() => {
    if (scrolled.current || current === 1) return;
    scrolled.current = true;
    document.getElementById(`m-${current}`)?.scrollIntoView({ block: "start" });
  }, [current]);

  const patch = (month: number, f: (m: M) => M) => setMonths((ms) => ms.map((m) => (m.month === month ? f(m) : m)));
  const save = async (p: Promise<boolean>) => {
    setStatus("saving");
    const ok = await p;
    setStatus(ok ? "saved" : "idle");
    if (ok) router.refresh();
  };

  /** A counter "+" adds a real log: today if it's this month, else the month's last (past) or first (future) day. */
  const dayFor = (month: number) => {
    const [from, to] = monthRange(props.year, month);
    if (props.year === ty && month === tm) return props.today;
    return props.today > to ? to : from;
  };
  const inc = (m: M, key: "gym" | "video") => {
    patch(m.month, (x) => ({ ...x, [key]: x[key] + 1 }));
    save(send({ method: "POST", url: "/api/logs", body: { goalKey: key, day: dayFor(m.month), value: 1, clientId: uid() } }));
  };
  const dec = (m: M, key: "gym" | "video") => {
    if (m[key] <= 0) return;
    const [from, to] = monthRange(props.year, m.month);
    patch(m.month, (x) => ({ ...x, [key]: Math.max(0, x[key] - 1) }));
    save(send({ method: "POST", url: "/api/logs/undo", body: { goalKey: key, from, to } }));
  };
  const check = (m: M, key: keyof M["checks"]) => {
    const done = !m.checks[key];
    patch(m.month, (x) => ({ ...x, checks: { ...x.checks, [key]: done } }));
    save(send({ method: "PUT", url: "/api/checks", body: { goalKey: key, year: props.year, month: m.month, done } }));
  };
  const item = (m: M, id: number) => {
    const it = m.items.find((x) => x.id === id)!;
    patch(m.month, (x) => ({ ...x, items: x.items.map((i) => (i.id === id ? { ...i, done: !i.done } : i)) }));
    save(send({ method: "PATCH", url: `/api/items/${id}`, body: { done: !it.done } }));
  };
  const timers = useRef<Record<number, ReturnType<typeof setTimeout>>>({});
  const actual = (m: M, raw: string) => {
    const v = raw.trim() === "" ? null : Math.max(0, Number(raw) || 0);
    patch(m.month, (x) => ({ ...x, actual: v }));
    clearTimeout(timers.current[m.month]);
    timers.current[m.month] = setTimeout(() => {
      save(send({ method: "PUT", url: "/api/month-actual", body: { year: props.year, month: m.month, total: v } }));
    }, 700);
  };

  const seasonCol = (q: number) => props.seasons.find((s) => s.quarter === q)?.colour ?? "var(--panel)";
  const gT = months.reduce((a, m) => a + m.gymTarget, 0), gL = months.reduce((a, m) => a + gMin(m), 0);
  const vT = months.reduce((a, m) => a + m.videoTarget, 0);
  const sumC = (k: "gym" | "video") => months.reduce((a, m) => a + Math.min(m[k], k === "gym" ? m.gymTarget : m.videoTarget), 0);
  const sumT = (k: keyof M["checks"]) => months.filter((m) => m.checks[k]).length;
  const goal = months.at(-1)?.total ?? 0;
  const last = [...months].reverse().find((m) => m.actual != null);
  const saved = last ? last.actual! : STARTING_SAVINGS;
  const tiles: [number, number, string, string?][] = [
    [sumC("gym"), gL, "gym sessions", `${gL}–${gT}`], [sumC("video"), vT, "videos online"], [sumT("meetup"), 12, "meetups"], [sumT("post"), 12, "LinkedIn posts"],
  ];
  const statusText = queued ? `${queued} change${queued > 1 ? "s" : ""} saved on this phone, syncing when online` : status === "saving" ? "Saving…" : "Saved and shared with Ali";

  if (!months.length) {
    return <main className="band"><div className="wrap"><h2>Month by month</h2><p className="lede">No month plan yet for {props.year}.</p></div></main>;
  }

  return (
    <main className="band months">
      <div className="wrap">
        <div className="mtop">
          <div>
            <h2>Month by month</h2>
            <p className="lede" style={{ marginBottom: 0 }}>The fixed monthly numbers, plus each month&apos;s one-offs. Tick things off as they happen.</p>
          </div>
          <p className="sync" role="status">{statusText}</p>
        </div>
        <div className="summary">
          {tiles.map(([v, t, label, shown]) => (
            <div className="sum" key={label}>
              <b>{v} / {shown ?? t}</b><span>{label}</span>
              <div className="bar"><i style={{ width: `${Math.min(100, (v / t) * 100)}%` }} /></div>
            </div>
          ))}
          <div className="sum">
            <b>{k2(saved)}</b><span>{last ? `saved by end of ${last.name}` : "saved today"} · goal {k2(goal)}</span>
            <div className="bar"><i style={{ width: `${Math.min(100, (saved / goal) * 100)}%` }} /></div>
          </div>
        </div>
        <div className="mgrid">
          {months.map((m) => {
            const p = progress(m), isNext = m.month === current;
            const diff = m.actual != null ? m.actual - m.total : 0;
            const ctr = (key: "gym" | "video", label: string, target: number, lo?: number) => {
              const v = m[key], min = lo ?? target;
              return (
                <div className={`ln${v >= min ? " done" : ""}`}>
                  <span className="lab" style={{ cursor: "default" }}><span>{label}</span></span>
                  <span className="ctr">
                    <button onClick={() => dec(m, key)} aria-label={`One less: ${label}, ${m.name}`} disabled={!props.hasGoals}>−</button>
                    <output>{v} / {lo ? `${lo}–${target}` : target}</output>
                    <button onClick={() => inc(m, key)} aria-label={`One more: ${label}, ${m.name}`} disabled={!props.hasGoals}>+</button>
                  </span>
                </div>
              );
            };
            const chk = (key: string, label: string, on: boolean, onChange: () => void) => (
              <div className={`ln${on ? " done" : ""}`} key={key}>
                <label className="lab"><input type="checkbox" className="ck" checked={on} onChange={onChange} disabled={!props.hasGoals && !key.startsWith("i")} /><span>{label}</span></label>
              </div>
            );
            return (
              <article className={`month${isNext ? " next" : ""}`} key={m.month} id={`m-${m.month}`}>
                <div className="mhead" style={{ background: seasonCol(m.quarter) }}>
                  <div><h3>{m.name}</h3><small>{isNext ? (ty === props.year ? "This month · " : "Next up · ") : ""}{Math.round(p * 100)}% done</small></div>
                  <div className="ring"><Ring p={p} /></div>
                </div>
                <div className="mbody">
                  {ctr("gym", "Gym sessions", m.gymTarget, gMin(m))}
                  {m.videoTarget > 0 && ctr("video", m.videoTarget > 1 ? "YouTube videos" : "YouTube video", m.videoTarget)}
                  {FIXED.map(([k, label]) => chk(k, label, m.checks[k], () => check(m, k)))}
                  <div className="sv">
                    <div className="pots">
                      <div><span>Buffer</span><b>{eur(m.pots.buffer)}</b></div>
                      <div><span>Invested</span><b>{eur(m.pots.invested)}</b></div>
                      <div><span>Travel fund</span><b>{eur(m.pots.travel + m.pots.japan)}</b>{m.pots.japan > 0 && <small>incl. Japan {eur(m.pots.japan)}</small>}</div>
                      <div className="tot"><span>Total</span><b>{eur(m.total)}</b></div>
                    </div>
                    <div className="t">{m.how}</div>
                    <label>
                      Actual total €
                      <input type="number" inputMode="numeric" min={0} step={100} value={m.actual ?? ""} placeholder="Enter total" onChange={(e) => actual(m, e.target.value)} />
                      {m.actual != null && <span className={`diff ${diff >= 0 ? "up" : "down"}`}>{diff >= 0 ? "+" : "−"}{eur(Math.abs(diff))} {diff >= 0 ? "ahead" : "behind"}</span>}
                    </label>
                  </div>
                  <p className="oneoff">This month</p>
                  {m.items.map((x) => chk(`i${x.id}`, x.title, x.done, () => item(m, x.id)))}
                </div>
              </article>
            );
          })}
        </div>
        <p className="note" style={{ color: "var(--muted)" }}>
          Savings targets are the running total of buffer, investments and the Japan fund, assuming Ali starts in February. With two incomes, about €4,800 a month is put away: €4,000 to the buffer or investments and €800 to the travel fund, which pays for every trip. What&apos;s left covers yearly bills and surprises. In Q1, €500 a month goes to finishing the house, so the buffer gets less. Figures are month-end balances; trip costs are rough estimates for two. Savings actuals are shared with Ali.
        </p>
      </div>
    </main>
  );
}
