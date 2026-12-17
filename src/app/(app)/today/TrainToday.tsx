import Link from "next/link";
import type { User } from "@/db/schema";
import { planWeek, thisWeek } from "@/lib/training";
import { sessionLabel } from "@/lib/training-plan";

/** Today's planned session from the 12-week block, one tap to the guided screen. Sits right under the hero on Today. */
export default async function TrainToday({ me, day }: { me: User; day: string }) {
  const w = await thisWeek(me, day).catch(() => null);
  if (!w || w.week > 12) return null;
  const d = w.days.find((x) => x.day === day)!;
  const l = sessionLabel(d.plan, planWeek(w.week || 1));
  const done = d.plan.kind === "run" ? d.done.run : d.plan.kind === "rest" ? d.done.mobility : d.done.gym;
  return (
    <section className="tsec trtoday"><div className="wrap">
      <div className="row" style={{ justifyContent: "space-between", marginBottom: 12 }}>
        <h2 style={{ fontSize: 24 }}><Link href="/health/train">Training</Link></h2>
        <Link href="/health/train" className="more">{w.week === 0 ? "Starts soon" : `Week ${w.week} of 12`} →</Link>
      </div>
      <Link href={l.href} className={`card tr-todaycard ${done ? "done" : ""}`}>
        <div><b>{l.title}</b><span>{l.sub}</span></div>
        <span className="tr-go">{done ? "Done ✓" : "Start"}</span>
      </Link>
      {!d.done.mobility && d.plan.kind !== "rest" && <Link href="/health/train/mobility" className="tr-mob">+ 10-minute mobility</Link>}
    </div></section>
  );
}
