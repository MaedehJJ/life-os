import Link from "next/link";
import { notFound } from "next/navigation";
import { getMe } from "@/lib/me";
import { todayISO } from "@/lib/dates";
import { lastSets, planWeek, thisWeek } from "@/lib/training";
import { WATCH, BRACE, MOBILITY, POSTURE, PAIN_RULES, RUN_COOL, RUN_WARM, STRENGTH, exercisesFor, howTo, mmss, runFor, runMinutes } from "@/lib/training-plan";
import { GuidedSession, StrengthSession, type Phase } from "../TrainClient";

export const dynamic = "force-dynamic";

export default async function SessionPage({ params }: { params: Promise<{ session: string }> }) {
  const { session } = await params;
  if (!["a", "b", "run", "mobility", "posture"].includes(session)) notFound();
  const me = (await getMe())!;
  const today = todayISO(me.timezone);
  const w = await thisWeek(me, today);
  const week = planWeek(w.week || 1);
  const todayDone = w.days.find((d) => d.day === today)!.done;

  let title: string, sub: string, body: React.ReactNode;
  if (session === "a" || session === "b") {
    const s = STRENGTH[session.toUpperCase() as "A" | "B"];
    const last = await lastSets(me);
    title = s.title; sub = `${s.focus} · week ${week} · about 55 minutes`;
    body = <StrengthSession session={s.key} week={week} today={today} brace={BRACE} pain={PAIN_RULES} doneToday={todayDone.gym}
      exercises={exercisesFor(s, week).map((e) => ({ key: e.key, name: e.name, sets: e.sets, reps: e.reps, rest: e.rest, load: e.load, cues: e.cues, swap: e.swap, howTo: howTo(e), watch: WATCH[e.key] ?? [] }))}
      warmup={s.warmup} cooldown={s.cooldown} last={last} />;
  } else if (session === "run") {
    const r = runFor(week);
    const phases: Phase[] = [{ label: "Brisk walk", detail: "Warm up. Shoulders relaxed, arms swinging.", seconds: RUN_WARM, kind: "walk" }];
    for (let k = 0; k < r.reps; k++) {
      phases.push({ label: r.walk ? `Jog ${k + 1} of ${r.reps}` : "Easy run", detail: "Slow enough to talk in full sentences. Short steps, land under your hips.", seconds: r.run, kind: "jog" });
      if (r.walk && k < r.reps - 1) phases.push({ label: "Walk", detail: "Recover, keep moving.", seconds: r.walk, kind: "walk" });
    }
    phases.push({ label: "Cool-down walk", detail: "Walk home easy. Then the figure-4 and hip flexor stretch.", seconds: RUN_COOL, kind: "walk" });
    const plan = r.walk ? `${r.reps}x${r.run}s jog/${r.walk}s walk` : `${r.run / 60} min continuous`;
    title = `Run/walk · week ${week}`; sub = `${runMinutes(r)} minutes outside`;
    body = <GuidedSession kind="run" phases={phases} today={today} week={week} plan={plan} pain={PAIN_RULES} doneToday={todayDone.run}
      intro={`${r.note} Put your phone in a pocket: it beeps, buzzes and says "jog" or "walk" at every change. Running in the dark: wear something bright.`} />;
  } else if (session === "posture") {
    const phases: Phase[] = POSTURE.flatMap((m) => m.perSide
      ? [{ label: `${m.name}, left`, detail: m.detail, seconds: m.seconds ?? 20, kind: "stretch" as const }, { label: `${m.name}, right`, detail: m.detail, seconds: m.seconds ?? 20, kind: "stretch" as const }]
      : [{ label: m.name, detail: m.detail, seconds: m.seconds ?? 20, kind: "stretch" as const }]);
    title = "Desk break"; sub = "2 minutes for your neck, shoulders and hips";
    body = <GuidedSession kind="posture" phases={phases} today={today} week={week} plan="posture" pain={PAIN_RULES} doneToday={false}
      intro="Every hour or two at the desk. Stand up, tap Start, follow the voice." />;
  } else {
    const phases: Phase[] = MOBILITY.flatMap((m) => m.perSide
      ? [{ label: `${m.name}, left`, detail: m.detail, seconds: m.seconds ?? 30, kind: "stretch" as const }, { label: `${m.name}, right`, detail: m.detail, seconds: m.seconds ?? 30, kind: "stretch" as const }]
      : [{ label: m.name, detail: m.detail, seconds: m.seconds ?? 30, kind: "stretch" as const }]);
    title = "Daily mobility"; sub = "10 minutes for your lower back, hips and sciatic nerve";
    body = <GuidedSession kind="mobility" phases={phases} today={today} week={week} plan="mobility" pain={PAIN_RULES} doneToday={todayDone.mobility}
      intro="Every day, also on rest days: in the evening, or as a break from the desk. Move slowly; stretches should pull, never hurt." />;
  }

  return (
    <main>
      <section className="page-hero">
        <div className="wrap">
          <p className="eyebrow"><Link href="/health/train" style={{ color: "inherit" }}>← Training</Link></p>
          <h1>{title}</h1>
          <p>{sub}</p>
        </div>
      </section>
      <section className="tsec" style={{ paddingBottom: 120 }}>
        <div className="wrap tr-wrap">{body}</div>
      </section>
    </main>
  );
}
