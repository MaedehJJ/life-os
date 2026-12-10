"use client";
import { useState } from "react";
import { useSave } from "@/lib/useSave";
import { ScorePicker } from "@/components/AreaForm";

type A = { key: string; name: string; colour: string; score: number };

export default function ReviewForms(p: {
  monthDay: string; monthName: string; quarterDay: string; quarterName: string; areas: A[];
  month: { notes: string; scores: Record<string, number> | null };
  quarter: { notes: string; lesson: string; joy: string; adjust: string };
}) {
  const m = useSave(), q = useSave();
  const [scores, setScores] = useState<Record<string, number>>(() => Object.fromEntries(p.areas.map((a) => [a.key, p.month.scores?.[a.key] ?? a.score])));
  const [mNotes, setMNotes] = useState(p.month.notes);
  const [qv, setQv] = useState(p.quarter);
  const [saved, setSaved] = useState<"m" | "q" | null>(null);
  return (
    <section className="sec">
      <div className="wrap cards2">
        <form className="form panel" onSubmit={async (e) => { e.preventDefault(); setSaved(null); if (await m.call("PUT", "/api/reviews", { periodType: "month", day: p.monthDay, notes: mNotes, wheelScores: scores })) setSaved("m"); }}>
          <h3>Monthly re-score · {p.monthName}</h3>
          <p className="small muted" style={{ margin: 0 }}>Score each area 1–10 as it is today. Saving updates the wheel and its history.</p>
          {p.areas.length === 0 && <p className="empty">Add areas first.</p>}
          <div className="rescore">
            {p.areas.map((a) => (
              <div className="rr" key={a.key}>
                <b className="row small"><span className="dot" style={{ background: a.colour }} />{a.name}</b>
                <ScorePicker label="" value={scores[a.key]} colour={a.colour} onChange={(n) => setScores((s) => ({ ...s, [a.key]: n }))} />
              </div>
            ))}
          </div>
          <label className="fl">Notes, incl. the budget check-in<textarea value={mNotes} onChange={(e) => setMNotes(e.target.value)} /></label>
          {m.error && <p className="err">{m.error}</p>}
          <div className="row" style={{ justifyContent: "flex-end" }}>{saved === "m" && <span className="small muted">Saved</span>}<button className="btn primary" disabled={m.busy || !p.areas.length}>Save month</button></div>
        </form>
        <form className="form panel" onSubmit={async (e) => { e.preventDefault(); setSaved(null); if (await q.call("PUT", "/api/reviews", { periodType: "quarter", day: p.quarterDay, notes: qv.notes, data: { lesson: qv.lesson, joy: qv.joy, adjust: qv.adjust } })) setSaved("q"); }}>
          <h3>Quarterly review · {p.quarterName}</h3>
          <label className="fl">Reread the 2026 lesson. What does it say about this quarter?<textarea value={qv.lesson} onChange={(e) => setQv({ ...qv, lesson: e.target.value })} /></label>
          <label className="fl">One small joy for the coming season<input value={qv.joy} onChange={(e) => setQv({ ...qv, joy: e.target.value })} maxLength={400} /></label>
          <label className="fl">What to adjust in the plan<textarea value={qv.adjust} onChange={(e) => setQv({ ...qv, adjust: e.target.value })} /></label>
          <label className="fl">Notes<textarea value={qv.notes} onChange={(e) => setQv({ ...qv, notes: e.target.value })} /></label>
          {q.error && <p className="err">{q.error}</p>}
          <div className="row" style={{ justifyContent: "flex-end" }}>{saved === "q" && <span className="small muted">Saved</span>}<button className="btn primary" disabled={q.busy}>Save quarter</button></div>
        </form>
      </div>
    </section>
  );
}
