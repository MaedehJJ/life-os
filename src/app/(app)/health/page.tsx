import Link from "next/link";
import { getMe } from "@/lib/me";
import { addDays, todayISO, weekRange } from "@/lib/dates";
import { foodBetween, measuresSince, sumDay, targets, training, weeklyWeights } from "@/lib/health";
import { BarChart } from "@/components/charts";
import { BodyLog, FoodList, MealLogger, Targets } from "./HealthClient";
import { checkinWeek, healthScore, weekCheckin } from "@/lib/health-week";
import { blockWeek, habitBands, trainingStart } from "@/lib/training";
import { bandLabel } from "@/lib/bands";

export const dynamic = "force-dynamic";

const short = (iso: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
const wd = (iso: string) => new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
const k = (n: number) => n.toLocaleString("en-GB");

export default async function HealthPage() {
  const me = (await getMe())!;
  const today = todayISO(me.timezone);
  const t = targets(me);
  const weekStart = weekRange(today)[0];
  const [todayFood, week, measures, train] = await Promise.all([
    foodBetween(me, today, today, true),
    foodBetween(me, addDays(today, -13), today),
    measuresSince(me, addDays(weekStart, -7 * 11)),
    training(me, weekStart, addDays(weekStart, 6)),
  ]);
  const [cf, ct] = checkinWeek(today);
  const [ci, hs, band] = await Promise.all([weekCheckin(me, cf, ct), healthScore(me, today), habitBands(me)]);
  // Before the first block week is over there's nothing to check in on: one "starts" card instead of zeros.
  const notYet = blockWeek(me, ct) === 0 && !hs.hasData;
  const note = (me.settings?.coachNotes ?? []).at(-1);

  const day = sumDay(todayFood);
  const left = t.kcal - day.kcal;
  const days14 = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13));
  const perDay = days14.map((d) => ({ d, ...sumDay(week.filter((r) => r.day === d)) }));
  const logged = perDay.filter((p) => p.kcal > 0 && p.d !== today);
  const avg7 = (() => {
    const last = logged.filter((p) => p.d >= addDays(today, -7));
    return last.length ? Math.round(last.reduce((a, p) => a + p.kcal, 0) / last.length) : null;
  })();

  const weeks = weeklyWeights(measures);
  const latest = [...measures].reverse().find((m) => m.weightKg != null);
  const todayM = measures.find((m) => m.day === today);
  const lastWaist = [...measures].reverse().find((m) => m.waistCm != null);
  const thisW = weeks.find((w) => w.week === weekStart);
  const prevW = weeks.find((w) => w.week === addDays(weekStart, -7));
  const delta = thisW && prevW ? Math.round((thisW.avg - prevW.avg) * 10) / 10 : null;

  return (
    <main>
      <section className="today-hero">
        <div className="wrap">
          <p className="eyebrow">Health · {wd(today)} {short(today)}</p>
          <h1>{day.kcal ? <>{k(day.kcal)} <span className="hl-of">of {k(t.kcal)} kcal</span></> : "Fuel and training"}</h1>
          <div className="hl-bars">
            <Meter label="Calories" value={day.kcal} target={t.kcal} unit="kcal" text={left >= 0 ? `${k(left)} left` : `${k(-left)} over`} />
            <Meter label="Protein" value={day.protein} target={t.protein} unit="g" text={day.protein >= t.protein ? "target reached" : `${t.protein - day.protein} g to go`} />
          </div>
          <nav className="navrow hl-nav"><Link href="/health/train">Training</Link><Link href="/health/runs">Runs</Link><Link href="/health/body">Body &amp; photos</Link><Link href="/health/train/posture">Desk break</Link></nav>
          {day.pending > 0 && <p className="hl-pending">{day.pending} meal{day.pending === 1 ? "" : "s"} waiting for Claude&apos;s estimate (runs every 6 hours), not counted yet.</p>}
        </div>
      </section>

      <section className="tsec">
        <div className="wrap tgrid">
          <div>
            <h2 style={{ fontSize: 24, marginBottom: 12 }}>Log a meal</h2>
            <MealLogger />
            <h2 style={{ fontSize: 24, margin: "26px 0 12px" }}>Today</h2>
            <FoodList rows={todayFood} />
          </div>
          <div>
            <Link href="/health/train" className="card tr-todaycard" style={{ marginBottom: 20 }}>
              <div><b>Training plan</b><span>12 weeks: strength A/B, run/walk, daily mobility. Guided sessions with timers.</span></div>
              <span className="tr-go">Open</span>
            </Link>
            <h2 style={{ fontSize: 24, marginBottom: 12 }}>This week</h2>
            <div className="kpis light hl-kpis">
              <div className="kpi"><b>{train.gym.length}</b><span>gym session{train.gym.length === 1 ? "" : "s"} (aim {bandLabel(band.gym)})</span></div>
              <div className="kpi"><b>{train.runs.length}</b><span>run{train.runs.length === 1 ? "" : "s"}{train.runs.length ? ` · ${Math.round(train.runs.reduce((a, r) => a + r.km, 0) * 10) / 10} km` : ""} (aim {bandLabel(band.run)})</span></div>
              <div className="kpi"><b>{avg7 != null ? k(avg7) : "–"}</b><span>kcal a day, last 7 logged days</span></div>
              <div className="kpi"><b>{thisW ? `${thisW.avg} kg` : latest ? `${latest.weightKg} kg` : "–"}</b>
                <span>{thisW ? `average this week${delta != null ? ` · ${delta > 0 ? "+" : ""}${delta} kg vs last` : ""}` : latest ? `last weighed ${short(latest.day)}` : "weekly average weight"}</span></div>
            </div>
            <p className="hint" style={{ margin: "10px 0 0" }}>Gym and runs come from what you log on <Link href="/today">Today</Link>. Charts for both are on <Link href="/progress">Progress</Link>.</p>
            <h2 style={{ fontSize: 24, margin: "26px 0 12px" }}>Weigh-in</h2>
            <BodyLog weight={todayM?.weightKg ?? null} waist={todayM?.waistCm ?? null} lastWaist={lastWaist ? { cm: lastWaist.waistCm!, day: short(lastWaist.day) } : null} />
          </div>
        </div>
      </section>

      {notYet ? (
        <section className="sec">
          <div className="wrap">
            <div className="panel hl-checkin">
              <p className="ctitle">Your training block starts {wd(trainingStart(me))} {short(trainingStart(me))}</p>
              <p className="csub">After its first week, the Sunday check-in (sessions against the plan, food, weight) and your Health score from the data show up here. Until then there&apos;s nothing to judge, so no zeros.</p>
            </div>
          </div>
        </section>
      ) : (
      <section className="sec">
        <div className="wrap cards2">
          <div className="panel hl-checkin">
            <p className="ctitle">{ct === today ? "Sunday check-in" : "Last week's check-in"} · {short(cf)}–{short(ct)}</p>
            <ul>
              <li><b>{ci.gym}/{ci.plannedGym}</b> strength sessions</li>
              <li><b>{ci.runs}/{ci.plannedRuns}</b> runs{ci.runKm ? ` · ${ci.runKm} km` : ""}</li>
              <li><b>{ci.mobility}/7</b> mobility days</li>
              <li><b>{ci.avgKcal != null ? k(ci.avgKcal) : "–"}</b> kcal a day{ci.foodDays ? ` (${ci.foodDays} days logged, ${ci.onTarget} on target)` : " (nothing logged)"}</li>
              <li><b>{ci.avgProtein ?? "–"}</b> g protein a day (aim {t.protein})</li>
              <li><b>{ci.weight != null ? `${ci.weight} kg` : "–"}</b> average weight{ci.weightChange != null ? ` · ${ci.weightChange > 0 ? "+" : ""}${ci.weightChange} kg vs the week before` : ""}</li>
              {ci.pains.length > 0 && <li className="hl-painli">Pain 3+ on {ci.pains.map((p) => `${wd(p.day)}${p.where ? ` (${p.where})` : ""}`).join(", ")}</li>}
            </ul>
            {note
              ? <div className="hl-note"><small>Claude&apos;s note for the week of {short(note.week)}</small>{note.text.split(/\n+/).map((l, i) => <p key={i}>{l}</p>)}</div>
              : <p className="csub" style={{ marginTop: 8 }}>Every Sunday evening Claude reads this, writes a short coaching note with next week&apos;s adjustments and sends it to Telegram. It shows up here too.</p>}
          </div>
          <div className="panel hl-checkin">
            <p className="ctitle">Health score from your data: <span className="hl-score">{hs.hasData ? hs.score : "–"}</span><span className="csub" style={{ display: "inline" }}> / 10</span></p>
            <p className="csub">The last 4 full weeks. From week 3 of your training block it updates the Health petal on the Year wheel every Sunday; your monthly re-score in Reviews still overrides it.</p>
            <ul className="hl-parts">
              {hs.parts.map((p) => (
                <li key={p.key}><span>{p.label} <i>{Math.round(p.weight * 100)}%</i></span><div className="hl-track ft"><i style={{ width: `${Math.round(p.value * 100)}%`, background: "#d9583b" }} /></div><small>{p.detail}</small></li>
              ))}
            </ul>
          </div>
        </div>
      </section>
      )}

      <section className="sec">
        <div className="wrap cards2">
          <div className="panel" style={{ background: "var(--bg)", border: "1px solid var(--line)" }}>
            <BarChart title="Calories, last 14 days" sub={`Shaded: your ${k(t.kcal)} kcal target. Days with nothing logged show as empty, not as zero eaten.`}
              data={perDay.map((p) => ({ label: wd(p.d).slice(0, 2), value: p.kcal, tip: `${wd(p.d)} ${short(p.d)}: ${p.kcal ? `${k(p.kcal)} kcal · ${p.protein} g protein` : "nothing logged"}${p.pending ? ` (${p.pending} waiting)` : ""}` }))}
              colour="#d9583b" unit=" kcal" band={{ min: t.kcal - 100, max: t.kcal + 100, label: `${k(t.kcal)} ± 100` }} labelEvery={1} />
          </div>
          <div className="panel" style={{ background: "var(--bg)", border: "1px solid var(--line)" }}>
            <p className="ctitle">Weight, weekly average</p>
            <p className="csub">Mon–Sun average of your morning weigh-ins. Aim: about 0.5 kg lower each week, roughly 2 kg a month.</p>
            {weeks.length ? (
              <table className="hl-weeks">
                <thead><tr><th>Week of</th><th>Average</th><th>Change</th><th>Weigh-ins</th></tr></thead>
                <tbody>
                  {[...weeks].reverse().slice(0, 8).map((w, i, arr) => {
                    const prev = arr[i + 1];
                    const d = prev ? Math.round((w.avg - prev.avg) * 10) / 10 : null;
                    return (
                      <tr key={w.week}>
                        <td>{short(w.week)}</td><td><b>{w.avg} kg</b></td>
                        <td className={d == null ? "" : d <= 0 ? "diff up" : "diff down"}>{d == null ? "–" : `${d > 0 ? "+" : ""}${d} kg`}</td>
                        <td>{w.n}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            ) : <p className="empty">Weigh yourself in the morning, after the toilet and before breakfast. Weekly averages show up here.</p>}
          </div>
        </div>
      </section>

      <section className="sec" style={{ paddingBottom: 40 }}>
        <div className="wrap">
          <Targets kcal={t.kcal} protein={t.protein} />
        </div>
      </section>
    </main>
  );
}

function Meter({ label, value, target, unit, text }: { label: string; value: number; target: number; unit: string; text: string }) {
  const pct = Math.min(100, (value / Math.max(1, target)) * 100);
  const over = value > target * 1.05;
  return (
    <div className="hl-meter">
      <div className="hl-mtop"><b>{label}</b><span>{k(value)} / {k(target)} {unit} · {text}</span></div>
      <div className="hl-track" role="meter" aria-valuenow={value} aria-valuemin={0} aria-valuemax={target} aria-label={label}>
        <i style={{ width: `${pct}%`, background: over ? "var(--down)" : "var(--gold)" }} />
      </div>
    </div>
  );
}
