import { getMe } from "@/lib/me";
import { getReviews } from "@/lib/data";
import { todayISO } from "@/lib/dates";
import { Spark } from "@/components/charts";
import ReviewForms from "./ReviewForms";
import { aiReady } from "@/lib/review-ai";

export const dynamic = "force-dynamic";
const fmt = (iso: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("en-GB", { ...o, timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
const LABEL: Record<string, string> = { week: "Week of", month: "Month", quarter: "Quarter" };

export default async function ReviewsPage() {
  const me = (await getMe())!;
  const { reviews, areas, scores } = await getReviews(me);
  const today = todayISO(me.timezone);
  const [y, m] = today.split("-").map(Number);
  const monthDay = `${y}-${String(m).padStart(2, "0")}-01`;
  const q = Math.floor((m - 1) / 3);
  const quarterDay = `${y}-${String(q * 3 + 1).padStart(2, "0")}-01`;
  const monthReview = reviews.find((r) => r.periodType === "month" && r.day === monthDay);
  const quarterReview = reviews.find((r) => r.periodType === "quarter" && r.day === quarterDay);

  return (
    <main>
      <section className="page-hero">
        <div className="wrap">
          <p className="eyebrow">Reviews</p>
          <h1>Look back, adjust</h1>
          <p>Weekly on Sunday (on the Week tab). Monthly on the first Sunday: re-score the wheel. Quarterly, a half day at the end of March, June, September and December.</p>
        </div>
      </section>
      <section className="sec">
        <div className="wrap">
          <h2>The wheel over time</h2>
          {areas.length === 0 ? <p className="empty">No areas yet.</p> : (
            <div className="multiples">
              {areas.map((a) => {
                const h = scores.filter((s) => s.areaId === a.id);
                return (
                  <div className="mult" key={a.id}>
                    <b><span className="dot" style={{ background: a.colour }} />{a.shortName || a.name}</b>
                    <Spark values={h.map((s) => s.score)} colour={a.colour} />
                    <span>{h.length ? `${h[0].score} → ${a.scoreNow} · target ${a.scoreTarget} · ${h.length} score${h.length > 1 ? "s" : ""}` : "No scores yet"}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>
      <ReviewForms
        monthDay={monthDay} monthName={fmt(monthDay, { month: "long", year: "numeric" })}
        quarterDay={quarterDay} quarterName={`Q${q + 1} ${y}`}
        areas={areas.map((a) => ({ key: a.key, name: a.shortName || a.name, colour: a.colour, score: a.scoreNow }))}
        month={{ notes: monthReview?.notes ?? "", scores: monthReview?.wheelScores ?? null }}
        quarter={{ notes: quarterReview?.notes ?? "", lesson: quarterReview?.data?.lesson ?? "", joy: quarterReview?.data?.joy ?? "", adjust: quarterReview?.data?.adjust ?? "" }}
        aiReady={aiReady()}
        aiDraft={quarterReview?.data?.ai ?? null}
      />
      <section className="sec" style={{ paddingBottom: 40 }}>
        <div className="wrap">
          <h2>History</h2>
          {reviews.length === 0 ? <p className="empty">No reviews yet.</p> : (
            <ul className="rlist">
              {reviews.slice(0, 40).map((r) => {
                const d = r.data ?? {};
                const lines = [d.wins, d.lesson && `Looking back: ${d.lesson}`, d.joy && `Small joy: ${d.joy}`, d.adjust && `Adjust: ${d.adjust}`,
                  d.nonNegotiables?.length ? `Next: ${d.nonNegotiables.join(" · ")}` : null, r.notes,
                  r.wheelScores ? `Wheel: ${Object.entries(r.wheelScores).map(([k, v]) => `${areas.find((a) => a.key === k)?.shortName || areas.find((a) => a.key === k)?.name || k} ${v}`).join(", ")}` : null].filter(Boolean);
                return (
                  <li key={r.id}>
                    <small>{LABEL[r.periodType] ?? r.periodType} {r.periodType === "week" ? fmt(r.day, { day: "numeric", month: "short", year: "numeric" }) : r.periodType === "month" ? fmt(r.day, { month: "long", year: "numeric" }) : `Q${Math.floor((Number(r.day.slice(5, 7)) - 1) / 3) + 1} ${r.day.slice(0, 4)}`}</small>
                    {lines.map((l, i) => <p key={i}>{l}</p>)}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </section>
    </main>
  );
}
