import { getMe } from "@/lib/me";
import { getRadar, getRoadmap, ROADMAP_START } from "@/lib/roadmap";
import { todayISO, weekRange, addDays } from "@/lib/dates";
import RoadmapClient from "./RoadmapClient";

export const dynamic = "force-dynamic";

export default async function RoadmapPage() {
  const me = (await getMe())!;
  const [rm, radar] = await Promise.all([getRoadmap(me), getRadar(me)]);
  const today = todayISO(me.timezone);

  // Radar streak: the last 8 weeks, did a verdict get logged?
  const thisWeek = weekRange(today)[0];
  const weeks = Array.from({ length: 8 }, (_, i) => addDays(thisWeek, -7 * (7 - i)));
  const streakWeeks = weeks.map((w) => radar.some((r) => r.day >= w && r.day <= addDays(w, 6)));
  let streak = 0;
  for (let i = streakWeeks.length - 1; i >= 0; i--) { if (streakWeeks[i]) streak++; else if (i !== streakWeeks.length - 1) break; }

  if (!rm.sprints.length) {
    return <main className="band"><div className="wrap"><h1>Roadmap</h1><p className="lede">No roadmap for this account.</p></div></main>;
  }
  return (
    <RoadmapClient
      sprints={rm.sprints}
      tierOrder={rm.tierOrder}
      interleave={rm.interleave}
      custom={rm.custom}
      pace={rm.pace}
      pythonSpread={rm.pythonSpread}
      totals={rm.totals!}
      end2027={rm.end2027 ? { seq: rm.end2027.seq, title: rm.end2027.title } : null}
      radar={radar.map((r) => ({ id: r.id, day: r.day, tool: r.tool, verdict: r.verdict, note: r.note }))}
      streakWeeks={streakWeeks}
      streak={streak}
      started={today >= ROADMAP_START}
      start={ROADMAP_START}
    />
  );
}
