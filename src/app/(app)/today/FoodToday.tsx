import Link from "next/link";
import type { User } from "@/db/schema";
import { foodBetween, sumDay, targets } from "@/lib/health";

/** Calories and protein so far, with a one-tap way to log a meal. Full log on /health. */
export default async function FoodToday({ me, day }: { me: User; day: string }) {
  const rows = await foodBetween(me, day, day).catch(() => null);
  if (!rows) return null;
  const t = targets(me), d = sumDay(rows);
  const bar = (v: number, max: number) => <div className="hl-track ft"><i style={{ width: `${Math.min(100, (v / max) * 100)}%`, background: v > max * 1.05 ? "var(--down)" : "#d9583b" }} /></div>;
  return (
    <div className="inboxcard" style={{ marginTop: 24 }}>
      <div className="row" style={{ justifyContent: "space-between", marginBottom: 12 }}>
        <h2 style={{ fontSize: 24 }}><Link href="/health">Food</Link></h2>
        <Link href="/health" className="more">Log a meal →</Link>
      </div>
      <div className="card ftcard">
        <p><b>{d.kcal.toLocaleString("en-GB")}</b> / {t.kcal.toLocaleString("en-GB")} kcal</p>{bar(d.kcal, t.kcal)}
        <p><b>{d.protein}</b> / {t.protein} g protein</p>{bar(d.protein, t.protein)}
        {d.pending > 0 && <p className="ftwait">{d.pending} photo{d.pending === 1 ? "" : "s"} waiting for Claude</p>}
      </div>
    </div>
  );
}
