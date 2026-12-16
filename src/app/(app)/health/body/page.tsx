import Link from "next/link";
import { and, asc, eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { getMe } from "@/lib/me";
import { todayISO } from "@/lib/dates";
import { measuresSince } from "@/lib/health";
import { Compare, Measure, PhotoSlot } from "./BodyClient";

export const dynamic = "force-dynamic";

const monthName = (ym: string) => new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${ym}-01T00:00:00Z`));
const r1 = (n: number) => Math.round(n * 10) / 10;

export default async function BodyPage() {
  const me = (await getMe())!;
  const today = todayISO(me.timezone);
  const ym = today.slice(0, 7);
  const [photos, measures] = await Promise.all([
    db.select({ id: s.progressPhotos.id, day: s.progressPhotos.day, pose: s.progressPhotos.pose }).from(s.progressPhotos)
      .where(and(eq(s.progressPhotos.userId, me.id))).orderBy(asc(s.progressPhotos.day), asc(s.progressPhotos.id)),
    measuresSince(me, "2000-01-01"),
  ]);
  // Newest photo per month and pose.
  const byMonth = new Map<string, { front?: number; side?: number; day: string }>();
  for (const p of photos) {
    const k = p.day.slice(0, 7);
    byMonth.set(k, { ...(byMonth.get(k) ?? { day: p.day }), [p.pose]: p.id, day: p.day });
  }
  const months = [...byMonth.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => ({ ym: k, label: monthName(k), ...v }));
  const cur = byMonth.get(ym);

  const mrows = [...new Set(measures.map((m) => m.day.slice(0, 7)))].sort().reverse().map((k) => {
    const ms = measures.filter((m) => m.day.startsWith(k));
    const w = ms.filter((m) => m.weightKg != null).map((m) => m.weightKg!);
    const lastOf = (f: "waistCm" | "hipsCm") => [...ms].reverse().find((m) => m[f] != null)?.[f] ?? null;
    return { ym: k, weight: w.length ? r1(w.reduce((a, x) => a + x, 0) / w.length) : null, waist: lastOf("waistCm"), hips: lastOf("hipsCm") };
  });
  const first = [...mrows].reverse()[0], last = mrows[0];
  const lastM = [...measures].reverse();

  return (
    <main>
      <section className="page-hero">
        <div className="wrap">
          <p className="eyebrow"><Link href="/health" style={{ color: "inherit" }}>← Health</Link></p>
          <h1>Body</h1>
          <p>A front and a side photo once a month, plus waist and hips. The scale hides muscle gain; photos and a tape measure don&apos;t. Same place, same light, same clothes, first thing in the morning. Only you can see these photos.</p>
          {first && last && first.ym !== last.ym && (
            <div className="kpis">
              <div className="kpi"><b>{first.weight != null && last.weight != null ? `${r1(last.weight - first.weight) > 0 ? "+" : ""}${r1(last.weight - first.weight)} kg` : "–"}</b><span>weight since {monthName(first.ym)}</span></div>
              <div className="kpi"><b>{first.waist != null && last.waist != null ? `${r1(last.waist - first.waist) > 0 ? "+" : ""}${r1(last.waist - first.waist)} cm` : "–"}</b><span>waist</span></div>
              <div className="kpi"><b>{first.hips != null && last.hips != null ? `${r1(last.hips - first.hips) > 0 ? "+" : ""}${r1(last.hips - first.hips)} cm` : "–"}</b><span>hips</span></div>
              <div className="kpi"><b>{months.length}</b><span>months with photos</span></div>
            </div>
          )}
        </div>
      </section>

      <section className="tsec">
        <div className="wrap tgrid">
          <div>
            <h2 style={{ fontSize: 24, marginBottom: 12 }}>{monthName(ym)}</h2>
            <div className="bd-slots">
              <PhotoSlot pose="front" id={cur?.front ?? null} />
              <PhotoSlot pose="side" id={cur?.side ?? null} />
            </div>
            {months.length > 1 && (
              <>
                <h2 style={{ fontSize: 24, margin: "26px 0 12px" }}>Compare</h2>
                <Compare months={months.map((m) => ({ ym: m.ym, label: m.label, front: m.front ?? null, side: m.side ?? null }))} />
              </>
            )}
          </div>
          <div>
            <h2 style={{ fontSize: 24, marginBottom: 12 }}>Measurements</h2>
            <Measure waist={lastM.find((m) => m.waistCm != null)?.waistCm ?? null} hips={lastM.find((m) => m.hipsCm != null)?.hipsCm ?? null} />
            <p className="hint" style={{ margin: "10px 0 0" }}>Waist: at the navel, relaxed, after breathing out. Hips: the widest point of your bum, feet together. Once a week is plenty.</p>
            {mrows.length > 0 && (
              <table className="hl-weeks" style={{ marginTop: 14 }}>
                <thead><tr><th>Month</th><th>Weight (avg)</th><th>Waist</th><th>Hips</th></tr></thead>
                <tbody>{mrows.map((m) => <tr key={m.ym}><td>{monthName(m.ym)}</td><td>{m.weight != null ? `${m.weight} kg` : "–"}</td><td>{m.waist != null ? `${m.waist} cm` : "–"}</td><td>{m.hips != null ? `${m.hips} cm` : "–"}</td></tr>)}</tbody>
              </table>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
