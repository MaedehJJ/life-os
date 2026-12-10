import { getMe } from "@/lib/me";
import { getProgress } from "@/lib/data";
import { PLAN_YEAR } from "@/lib/config";
import { addDays, todayISO, weekRange } from "@/lib/dates";
import { BarChart, LineChart } from "@/components/charts";

export const dynamic = "force-dynamic";
const short = (iso: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
const eur = (n: number) => "€" + (Math.round(n / 100) / 10).toString() + "k";

export default async function ProgressPage() {
  const me = (await getMe())!;
  const today = todayISO(me.timezone);
  const p = await getProgress(me, PLAN_YEAR);

  // Weeks of the plan year up to today; before the year starts, the last 12 weeks.
  const yearStart = weekRange(`${PLAN_YEAR}-01-01`)[0];
  const thisWeek = weekRange(today)[0];
  const start = thisWeek < yearStart ? addDays(thisWeek, -7 * 11) : yearStart;
  const weeks: string[] = [];
  for (let w = start; w <= thisWeek && w <= `${PLAN_YEAR}-12-31`; w = addDays(w, 7)) weeks.push(w);
  const gym = weeks.map((w) => {
    const n = p.gymDays.filter((d) => d >= w && d <= addDays(w, 6)).length;
    return { label: short(w), value: n, tip: `Week of ${short(w)}: ${n} session${n === 1 ? "" : "s"}` };
  });
  const gymAvg = gym.length ? gym.reduce((a, g) => a + g.value, 0) / gym.length : 0;
  const longestGap = (() => {
    const days = [...new Set(p.gymDays)].sort();
    let best = 0;
    for (let i = 1; i < days.length; i++) best = Math.max(best, (Date.parse(days[i]) - Date.parse(days[i - 1])) / 864e5);
    return best;
  })();

  const runs = p.runs.slice(-30);
  const pace = (r: (typeof runs)[number]) => (r.minutes && r.km ? r.minutes / r.km : null);
  const fmtPace = (v: number | null) => (v == null ? "–" : `${Math.floor(v)}:${String(Math.round((v % 1) * 60)).padStart(2, "0")}/km`);
  const best5k = p.runs.filter((r) => r.km >= 5 && r.minutes).sort((a, b) => a.minutes! - b.minutes!)[0];
  const longest = Math.max(0, ...p.runs.map((r) => r.km));
  const lastActual = [...p.savings].reverse().find((s) => s.actual != null);

  return (
    <main>
      <section className="page-hero">
        <div className="wrap">
          <p className="eyebrow">Progress</p>
          <h1>How it&apos;s actually going</h1>
          <p>Straight from your logs, no smoothing. Gym is judged against the 2–3 a week range; savings against the month-end plan.</p>
          <div className="kpis">
            <div className="kpi"><b>{gymAvg.toFixed(1)}</b><span>gym sessions a week on average</span></div>
            <div className="kpi"><b>{longestGap ? `${longestGap} d` : "–"}</b><span>longest gap between gym sessions</span></div>
            <div className="kpi"><b>{longest ? `${longest} km` : "–"}</b><span>longest run</span></div>
            <div className="kpi"><b>{best5k ? `${best5k.minutes} min` : "–"}</b><span>best 5 km+ time (goal: under 30)</span></div>
          </div>
        </div>
      </section>
      <section className="sec">
        <div className="wrap cards2">
          <div className="panel" style={{ background: "var(--bg)", border: "1px solid var(--line)" }}>
            <BarChart title="Gym sessions per week" sub={`Weeks from ${short(weeks[0] ?? today)}. Shaded: the 2–3 target.`}
              data={gym} colour="#d9583b" band={p.gymGoal?.min != null ? { min: p.gymGoal.min, max: p.gymGoal.max ?? p.gymGoal.min, label: `${p.gymGoal.min}–${p.gymGoal.max ?? p.gymGoal.min} a week` } : undefined}
              labelEvery={Math.max(1, Math.ceil(gym.length / 8))} />
          </div>
          <div className="panel" style={{ background: "var(--bg)", border: "1px solid var(--line)" }}>
            {runs.length ? (
              <BarChart title="Runs" sub={`Distance of your last ${runs.length} run${runs.length === 1 ? "" : "s"}, with pace on hover.`}
                data={runs.map((r) => ({ label: short(r.day), value: r.km, tip: `${short(r.day)}: ${r.km} km${r.minutes ? ` in ${r.minutes} min · ${fmtPace(pace(r))}` : ""}` }))}
                colour="#d9583b" unit=" km" band={{ min: 5, max: 5, label: "5 km" }} labelEvery={Math.max(1, Math.ceil(runs.length / 8))} />
            ) : <><p className="ctitle">Runs</p><p className="empty">No runs logged yet. Log one from Today.</p></>}
          </div>
        </div>
      </section>
      <section className="sec" style={{ paddingBottom: 40 }}>
        <div className="wrap panel" style={{ background: "var(--bg)", border: "1px solid var(--line)" }}>
          <LineChart
            title={`Savings, actual vs plan (${PLAN_YEAR})`}
            sub={lastActual ? `End of ${lastActual.name}: ${eur(lastActual.actual!)} against ${eur(lastActual.plan)} planned.` : "Enter month-end totals on the Month or Money page to see the actual line."}
            labels={p.savings.map((s) => s.name.slice(0, 3))}
            series={[
              { name: "Plan", colour: "var(--muted)", dash: true, values: p.savings.map((s) => s.plan) },
              { name: "Actual", colour: "#2f7a72", values: p.savings.map((s) => s.actual) },
            ]}
            format="eurk"
          />
        </div>
      </section>
    </main>
  );
}
