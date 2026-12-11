"use client";
import { useState } from "react";
import { useSave } from "@/lib/useSave";
import { ScorePicker } from "@/components/AreaForm";

type A = { key: string; name: string; colour: string; score: number };

export default function ReviewForms(p: {
  monthDay: string; monthName: string; quarterDay: string; quarterName: string; areas: A[];
  month: { notes: string; scores: Record<string, number> | null };
  quarter: { notes: string; lesson: string; joy: string; adjust: string };
  aiReady: boolean;
  aiDraft: { headline: string; lesson: string; joy: string; adjust: string; notes: string; areas: { key: string; score: number; why: string }[]; generatedAt: string } | null;
}) {
  const m = useSave(), q = useSave();
  const [scores, setScores] = useState<Record<string, number>>(() => Object.fromEntries(p.areas.map((a) => [a.key, p.month.scores?.[a.key] ?? a.score])));
  const [mNotes, setMNotes] = useState(p.month.notes);
  const [qv, setQv] = useState(p.quarter);
  const [saved, setSaved] = useState<"m" | "q" | null>(null);
  const ai = useSave();
  const [suggest, setSuggest] = useState<{ headline: string; areas: { key: string; score: number; why: string }[] } | null>(null);
  const applyDraft = (d: NonNullable<typeof p.aiDraft>) => {
    const filled = qv.lesson || qv.adjust || qv.notes;
    if (filled && !window.confirm("Replace what's in the quarterly form with Claude's draft?")) return;
    setQv({ lesson: d.lesson, joy: d.joy.slice(0, 400), adjust: d.adjust, notes: `${d.headline}\n\n${d.notes}` });
    setSuggest({ headline: d.headline, areas: d.areas });
    setSaved(null);
  };
  const draft = async () => {
    const filled = qv.lesson || qv.adjust || qv.notes;
    if (filled && !window.confirm("Replace what's in the quarterly form with Claude's draft?")) return;
    const r = await ai.call("POST", "/api/reviews/draft", { quarterDay: p.quarterDay });
    const d = r?.draft as { headline: string; lesson: string; joy: string; adjust: string; notes: string; areas: { key: string; score: number; why: string }[] } | undefined;
    if (!d) return;
    setQv({ lesson: d.lesson, joy: d.joy.slice(0, 400), adjust: d.adjust, notes: `${d.headline}\n\n${d.notes}` });
    setSuggest({ headline: d.headline, areas: d.areas });
    setSaved(null);
  };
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
          <div className="row" style={{ justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
            <h3 style={{ margin: 0 }}>Quarterly review · {p.quarterName}</h3>
            {p.aiReady && <button type="button" className="linkbtn sm ai-btn" disabled={ai.busy} onClick={draft}>{ai.busy ? "Reading your quarter…" : "✦ Draft with Claude"}</button>}
          </div>
          {ai.busy && <p className="small muted" style={{ margin: 0 }}>Claude is reading your logs, scores, roadmap and money for this quarter. This takes about a minute.</p>}
          {ai.error && <p className="err">{ai.error}</p>}
          {p.aiDraft && !suggest && (
            <div className="ai-suggest">
              <p className="small" style={{ margin: "0 0 6px" }}><b>✦ Claude&apos;s review is ready</b> <span className="muted">· {new Date(p.aiDraft.generatedAt).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</span></p>
              <p className="small" style={{ margin: "0 0 10px" }}>{p.aiDraft.headline}</p>
              <button type="button" className="linkbtn sm ai-btn" onClick={() => applyDraft(p.aiDraft!)}>Use this draft</button>
            </div>
          )}
          {suggest && (
            <div className="ai-suggest">
              <p className="small" style={{ margin: "0 0 8px" }}><b>Draft filled in below. Edit it, then save.</b> Suggested scores:</p>
              <ul>
                {suggest.areas.map((s) => {
                  const a = p.areas.find((x) => x.key === s.key);
                  if (!a) return null;
                  const delta = s.score - a.score;
                  return <li key={s.key}><span className="dot" style={{ background: a.colour }} /><b>{a.name} {s.score}</b>{delta !== 0 && <span className={delta > 0 ? "up" : "down"}> ({delta > 0 ? "+" : ""}{delta})</span>} <span className="muted">{s.why}</span></li>;
                })}
              </ul>
              <button type="button" className="linkbtn sm" onClick={() => setScores((cur) => ({ ...cur, ...Object.fromEntries(suggest.areas.map((x) => [x.key, x.score])) }))}>Put these in the monthly re-score</button>
            </div>
          )}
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
