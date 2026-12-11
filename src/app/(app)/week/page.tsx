import Link from "next/link";
import { getMe } from "@/lib/me";
import { getWeek } from "@/lib/data";
import { addDays, isoOk, todayISO } from "@/lib/dates";
import WeekReview from "./WeekReview";

export const dynamic = "force-dynamic";
const DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const fmt = (iso: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));

export default async function WeekPage({ searchParams }: { searchParams: Promise<{ w?: string }> }) {
  const me = (await getMe())!;
  const today = todayISO(me.timezone);
  const { w } = await searchParams;
  const d = await getWeek(me, isoOk(w) ? w : today);
  const isThisWeek = today >= d.from && today <= d.to;
  const met = d.goals.filter((g) => g.min != null && g.value >= g.min).length;
  const h = (g: (typeof d.goals)[number], n: number | null) => (n == null ? "" : g.unit === "min" ? +(n / 60).toFixed(1) : n);

  return (
    <main>
      <section className="page-hero">
        <div className="wrap">
          <p className="eyebrow">{isThisWeek ? "This week" : "Week"}</p>
          <h1>{fmt(d.from)} – {fmt(d.to)}</h1>
          <p>{d.goals.length ? `${met} of ${d.goals.length} weekly goals met${isThisWeek ? " so far" : ""}.` : "No weekly goals yet."}</p>
          {d.lastWeeksPlan.length > 0 && (
            <>
              <p style={{ marginTop: 18, fontWeight: 700, color: "var(--onmoss)" }}>This week&apos;s three non-negotiables</p>
              <ol className="nn">{d.lastWeeksPlan.map((x, i) => <li key={i}>{x}</li>)}</ol>
            </>
          )}
          <div className="navrow">
            <Link href={`/week?w=${addDays(d.from, -7)}`}>← Previous</Link>
            {!isThisWeek && <Link href="/week">This week</Link>}
            <Link href={`/week?w=${addDays(d.from, 7)}`}>Next →</Link>
          </div>
        </div>
      </section>
      <section className="sec">
        <div className="wrap">
          <h2>Weekly goals</h2>
          {d.goals.length === 0 ? <p className="empty">Add weekly goals on the <Link href="/goals">goals page</Link>.</p> : (
            <div className="wgrid" role="table" aria-label="Weekly goals by day">
              <span role="columnheader" />
              {d.days.map((day, i) => <span key={day} role="columnheader" className={`hd${day === today ? " today" : ""}`}>{DOW[i]}</span>)}
              <span role="columnheader" className="hd" style={{ textAlign: "right" }}>Week</span>
              {d.goals.map((g) => (
                <div key={g.id} role="row" style={{ display: "contents" }}>
                  <span role="cell" className="gl"><span className="dot" style={{ background: g.colour }} />{g.title}{g.together && <span className="tog" title={g.owner ? `${g.owner}'s goal, shared with you` : "Shared: both of your logs count"}>together</span>}</span>
                  {g.perDay.map((v, i) => (
                    <span role="cell" key={i} className={`cell${v ? " on" : ""}`} style={v ? { background: g.colour } : undefined} title={`${DOW[i]}: ${v}`}>
                      {v ? (g.unit === "min" ? v : v > 1 ? v : "✓") : ""}
                    </span>
                  ))}
                  <span role="cell" className={`tot${g.min != null && g.value >= g.min ? " met" : ""}`}>
                    {h(g, g.value)} / {g.max != null && g.max !== g.min ? `${h(g, g.min)}–${h(g, g.max)}` : h(g, g.min)}{g.unit === "min" ? " h" : ""}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
      <section className="sec" style={{ paddingBottom: 40 }}>
        <div className="wrap">
          <h2>Sunday review</h2>
          <p className="lede">20 minutes on Sunday at 20:00: how the week went, and next week&apos;s three non-negotiables.</p>
          <WeekReview
            day={d.from}
            initial={{ wins: d.review?.data?.wins ?? "", notes: d.review?.notes ?? "", nonNegotiables: d.review?.data?.nonNegotiables ?? [] }}
          />
        </div>
      </section>
    </main>
  );
}
