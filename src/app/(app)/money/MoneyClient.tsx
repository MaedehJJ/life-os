"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { send } from "@/lib/sync";
import { useSave } from "@/lib/useSave";
import { LineChart } from "@/components/charts";
import { MONTH_NAMES } from "@/lib/dates";

type Month = { month: number; name: string; how: string; buffer: number; invested: number; travel: number; japan: number; total: number; actual: number | null };
type Trip = { id: number; title: string; country: string | null; month: number; estCost: number | null; actualCost: number | null; status: string };
type Budget = { id: number; pot: string; title: string; amount: number; from: string; to: string; spent: number };
type Entry = { id: number; pot: string; day: string; amount: number; note: string | null };

const eur = (n: number) => "€" + Math.round(n).toLocaleString("en-US");
const STARTING_SAVINGS = 5000; // docs/context.md: "Savings today: ~€5k"

export default function MoneyClient({ year, today, months: initial, trips, budgets, entries, learning }: {
  year: number; today: string; months: Month[]; trips: Trip[]; budgets: Budget[]; entries: Entry[]; learning: { done: number; total: number };
}) {
  const router = useRouter();
  const [months, setMonths] = useState(initial);
  const timers = useRef<Record<number, ReturnType<typeof setTimeout>>>({});
  const setActual = (m: number, raw: string) => {
    const v = raw.trim() === "" ? null : Math.max(0, Number(raw) || 0);
    setMonths((ms) => ms.map((x) => (x.month === m ? { ...x, actual: v } : x)));
    clearTimeout(timers.current[m]);
    timers.current[m] = setTimeout(async () => {
      if (await send({ method: "PUT", url: "/api/month-actual", body: { year, month: m, total: v } })) router.refresh();
    }, 700);
  };
  const last = [...months].reverse().find((m) => m.actual != null);
  const end = months.at(-1);
  const [ty, tm] = today.split("-").map(Number);
  const planNow = ty === year ? months.find((m) => m.month === tm) : ty < year ? null : end;
  const travelSpent = trips.reduce((a, t) => a + (t.actualCost ?? 0), 0);
  const travelEst = trips.reduce((a, t) => a + (t.estCost ?? 0), 0);

  return (
    <main>
      <section className="page-hero">
        <div className="wrap">
          <p className="eyebrow">Money · shared with Ali</p>
          <h1>{last ? `${eur(last.actual!)} saved` : `${eur(STARTING_SAVINGS)} saved today`}</h1>
          <p>{last ? `End of ${last.name}: ${last.actual! >= last.total ? `${eur(last.actual! - last.total)} ahead of` : `${eur(last.total - last.actual!)} behind`} the plan of ${eur(last.total)}.` : `The plan reaches ${end ? eur(end.total) : "–"} by December ${year}.`} Figures assume Ali starts in February; the 31 March checkpoint can change them.</p>
          {end && (
            <div className="kpis">
              <div className="kpi"><b>{eur(end.buffer)}</b><span>buffer by December (6 months)</span></div>
              <div className="kpi"><b>{eur(end.invested)}</b><span>invested by December</span></div>
              <div className="kpi"><b>{eur(end.japan)}</b><span>Japan fund by December</span></div>
              <div className="kpi"><b>{planNow ? eur(planNow.total) : "–"}</b><span>{planNow ? `plan for end of ${planNow.name}` : "plan starts in January"}</span></div>
            </div>
          )}
          <div className="navrow"><Link href="/roadmap/money">Learning track · {learning.done} of {learning.total} topics</Link></div>
        </div>
      </section>

      <section className="sec">
        <div className="wrap panel" style={{ background: "var(--bg)", border: "1px solid var(--line)" }}>
          <LineChart title="Month-end total, actual vs plan" sub="Buffer + invested + travel fund + Japan." labels={months.map((m) => m.name.slice(0, 3))}
            series={[{ name: "Plan", colour: "var(--muted)", dash: true, values: months.map((m) => m.total) }, { name: "Actual", colour: "#2f7a72", values: months.map((m) => m.actual) }]}
            format="eurk" />
        </div>
      </section>

      <section className="sec">
        <div className="wrap">
          <h2>Pots by month</h2>
          <div className="scrollx">
            <table className="tbl">
              <thead><tr><th>Month</th><th className="r pot">Buffer</th><th className="r pot">Invested</th><th className="r pot">Travel</th><th className="r pot">Japan</th><th className="r">Plan total</th><th className="r">Actual total</th><th className="r">Diff</th></tr></thead>
              <tbody>
                {months.map((m) => {
                  const diff = m.actual != null ? m.actual - m.total : null;
                  return (
                    <tr key={m.month} title={m.how}>
                      <td><b>{m.name.slice(0, 3)}</b></td>
                      <td className="r pot">{eur(m.buffer)}</td><td className="r pot">{eur(m.invested)}</td><td className="r pot">{eur(m.travel)}</td><td className="r pot">{eur(m.japan)}</td>
                      <td className="r"><b>{eur(m.total)}</b></td>
                      <td className="r"><input type="number" inputMode="numeric" min={0} step={100} value={m.actual ?? ""} placeholder="–" onChange={(e) => setActual(m.month, e.target.value)} aria-label={`Actual total, ${m.name}`} /></td>
                      <td className="r">{diff == null ? "" : <span className={`diff ${diff >= 0 ? "up" : "down"}`}>{diff >= 0 ? "+" : "−"}{eur(Math.abs(diff))}</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="small muted">Hover a month (or see the Month tab) for how each month&apos;s money is split. Rule: with two incomes about €4,800 a month is put away, €4,000 to the buffer then investments and €800 to the travel fund.</p>
        </div>
      </section>

      <section className="sec">
        <div className="wrap cards2">
          {budgets.map((b) => <BudgetCard key={b.id} b={b} entries={entries.filter((e) => e.pot === b.pot && e.day <= b.to)} />)}
          <div className="panel">
            <h3 style={{ marginBottom: 4 }}>Trips</h3>
            <p className="small muted" style={{ marginTop: 0 }}>Paid from the travel fund. Spent so far {eur(travelSpent)} of about {eur(travelEst)} estimated.</p>
            {trips.map((t) => <TripRow key={t.id} t={t} />)}
          </div>
        </div>
      </section>
      <div style={{ height: 32 }} />
    </main>
  );
}

function BudgetCard({ b, entries }: { b: Budget; entries: Entry[] }) {
  const { call, busy, error } = useSave();
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const pct = Math.min(100, (b.spent / b.amount) * 100);
  const over = b.spent > b.amount;
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await call("POST", "/api/money", { pot: b.pot, amount: Math.round(Number(amount)), note })) { setAmount(""); setNote(""); }
  };
  return (
    <div className="panel">
      <h3 style={{ marginBottom: 4 }}>{b.title}</h3>
      <div className="budget">
        <div className="spread small"><b>{eur(b.spent)} spent</b><span className={over ? "diff down" : "muted"}>{over ? `${eur(b.spent - b.amount)} over` : `${eur(b.amount - b.spent)} left`} of {eur(b.amount)}</span></div>
        <div className="track"><i style={{ width: `${pct}%`, background: over ? "var(--down)" : "#a8744f" }} /></div>
      </div>
      <form className="row" onSubmit={add} style={{ marginTop: 12 }}>
        <label className="fl" style={{ flex: "0 0 7em" }}>€<input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} required pattern="[0-9]+" aria-label="Amount in euros" /></label>
        <label className="fl" style={{ flex: 1 }}>What<input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Lamp, rug, plants…" /></label>
        <button className="btn primary" disabled={busy} style={{ alignSelf: "flex-end" }}>Add</button>
      </form>
      {error && <p className="err">{error}</p>}
      {entries.length > 0 && (
        <ul className="radar">
          {[...entries].reverse().slice(0, 10).map((e) => (
            <li key={e.id} style={{ gridTemplateColumns: "minmax(0,1fr) auto auto" }}>
              <span>{e.note || "—"} <span className="small muted">· {e.day}</span></span>
              <b>{eur(e.amount)}</b>
              <button className="linkbtn sm" onClick={() => call("DELETE", `/api/money/${e.id}`)} aria-label={`Remove ${e.note ?? "entry"}`}>×</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function TripRow({ t }: { t: Trip }) {
  const router = useRouter();
  const [cost, setCost] = useState(t.actualCost?.toString() ?? "");
  const [status, setStatus] = useState(t.status);
  const save = async (body: Record<string, unknown>) => { if (await send({ method: "PATCH", url: `/api/trips/${t.id}`, body })) router.refresh(); };
  return (
    <div className="ln" style={{ flexWrap: "wrap", padding: "6px 0" }}>
      <span style={{ flex: 1, minWidth: "10em" }}><b>{t.country ?? t.title}</b> <span className="small muted">· {MONTH_NAMES[t.month - 1]} · ~{eur(t.estCost ?? 0)}</span></span>
      <select value={status} onChange={(e) => { setStatus(e.target.value); save({ status: e.target.value }); }} aria-label={`Status of ${t.title}`}
        style={{ font: "inherit", fontSize: 14, padding: "6px 8px", borderRadius: 8, border: "1px solid var(--line)", background: "var(--bg)", color: "var(--ink)" }}>
        {["planned", "booked", "done", "cancelled"].map((s) => <option key={s} value={s}>{s}</option>)}
      </select>
      <input inputMode="numeric" value={cost} placeholder="Actual €" onChange={(e) => setCost(e.target.value)}
        onBlur={() => save({ actualCost: cost.trim() === "" ? null : Math.round(Number(cost)) })} aria-label={`Actual cost of ${t.title}`}
        style={{ font: "inherit", fontSize: 14, width: "6.5em", padding: "6px 8px", borderRadius: 8, border: "1px solid var(--line)", background: "var(--bg)", color: "var(--ink)", textAlign: "right" }} />
    </div>
  );
}
