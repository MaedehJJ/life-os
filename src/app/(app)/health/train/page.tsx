import Link from "next/link";
import { getMe } from "@/lib/me";
import { todayISO } from "@/lib/dates";
import { planWeek, thisWeek, trainingStart } from "@/lib/training";
import { PAIN_RULES, PHASES, RUNS, STRENGTH, WEEKS, exercisesFor, mmss, phaseOf, runFor, sessionLabel } from "@/lib/training-plan";
import { StartDate } from "./TrainClient";

export const dynamic = "force-dynamic";

const wd = (iso: string) => new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
const short = (iso: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
export default async function TrainPage() {
  const me = (await getMe())!;
  const today = todayISO(me.timezone);
  const w = await thisWeek(me, today);
  const week = planWeek(w.week || 1);
  const phase = phaseOf(week);
  const todayPlan = w.days.find((d) => d.day === today)!;
  const t = sessionLabel(todayPlan.plan, week);
  const doneToday = todayPlan.done.gym || todayPlan.done.run;

  return (
    <main>
      <section className="today-hero">
        <div className="wrap">
          <p className="eyebrow"><Link href="/health" style={{ color: "inherit" }}>Health</Link> · Training</p>
          <h1>{w.week === 0 ? `Starts ${wd(trainingStart(me))} ${short(trainingStart(me))}` : w.week > WEEKS ? "Block finished" : `Week ${w.week} of ${WEEKS}`}</h1>
          <p style={{ margin: "10px 0 0", color: "var(--onmoss2)", fontSize: 14, maxWidth: "62ch" }}><b style={{ color: "var(--gold)" }}>{phase.name}.</b> {phase.text}{w.week === 0 ? " Until then, treat this week as a try-out: do any week-1 session to learn the gym and the timer." : ""}</p>
          <div className="tr-today">
            <div>
              <small>Today · {wd(today)}</small>
              <b>{t.title}</b>
              <span>{t.sub}</span>
            </div>
            <Link className="btn primary" href={t.href}>{doneToday ? "Done ✓ · open" : todayPlan.plan.kind === "rest" ? "Mobility" : "Start"}</Link>
          </div>
        </div>
      </section>

      <section className="tsec">
        <div className="wrap tgrid">
          <div>
            <h2 style={{ fontSize: 24, marginBottom: 12 }}>This week</h2>
            <ol className="tr-week">
              {w.days.map((d) => {
                const l = sessionLabel(d.plan, week);
                const done = d.plan.kind === "run" ? d.done.run : d.plan.kind === "rest" ? d.done.mobility : d.done.gym;
                return (
                  <li key={d.day} className={`${d.day === today ? "now" : ""} ${done ? "done" : ""} ${d.plan.kind}`}>
                    <span className="tr-d">{wd(d.day)}<i>{short(d.day)}</i></span>
                    <Link href={l.href}><b>{l.title}</b><span>{l.sub}</span></Link>
                    <span className="tr-mark" aria-label={done ? "done" : "not done"}>{done ? "✓" : ""}</span>
                  </li>
                );
              })}
            </ol>
            <p className="hint" style={{ marginTop: 10 }}>Swapped days are fine: open any session and do it today. The plan has 3 of each; what counts is 2–3 strength sessions, 2–3 runs and no gap longer than a few days. Mobility done {w.mobilityCount} of 7 days.</p>
            <p className="tr-pain">{PAIN_RULES}</p>
          </div>
          <div>
            <h2 style={{ fontSize: 24, marginBottom: 12 }}>The sessions</h2>
            <div className="tr-cards">
              {(["A", "B"] as const).map((k) => (
                <Link key={k} href={`/health/train/${k.toLowerCase()}`} className="card tr-card">
                  <b>{STRENGTH[k].title}</b><span>{STRENGTH[k].focus}</span>
                  <ul>{exercisesFor(STRENGTH[k], week).map((e) => <li key={e.key}>{e.name} <i>{e.sets} × {e.reps}</i></li>)}</ul>
                </Link>
              ))}
              <Link href="/health/train/run" className="card tr-card"><b>Run/walk, week {week}</b><span>{runFor(week).note}</span></Link>
              <Link href="/health/runs" className="card tr-card"><b>Run history</b><span>Distance, pace and route of every run, and how close you are to 5 km.</span></Link>
              <Link href="/health/train/posture" className="card tr-card"><b>Desk break, 2 min</b><span>Neck, shoulders and hips. Your calendar reminds you on weekdays.</span></Link>
              <Link href="/health/train/mobility" className="card tr-card"><b>Daily mobility</b><span>10 minutes for your lower back, hips and sciatic nerve. Every day, also on rest days.</span></Link>
            </div>
            <details className="olddigest" style={{ marginTop: 16 }}>
              <summary>The 12 weeks</summary>
              <ol className="tr-plan">
                {RUNS.map((r, i) => (
                  <li key={i} className={i + 1 === week ? "now" : ""}>
                    <b>Week {i + 1}</b>{PHASES.find((p) => p.from === i + 1) ? ` · ${PHASES.find((p) => p.from === i + 1)!.name}` : ""}
                    <span>Run: {r.walk ? `${r.reps} × ${mmss(r.run)} jog / ${mmss(r.walk)} walk` : `${r.run / 60} min continuous`}{i === 2 ? " · Romanian deadlift starts in B" : ""}{i === 11 ? " · re-test the 3 lifts" : ""}</span>
                  </li>
                ))}
              </ol>
            </details>
            <StartDate start={trainingStart(me)} />
          </div>
        </div>
      </section>
    </main>
  );
}
