"use client";
import { useState } from "react";
import { useSave } from "@/lib/useSave";

/** Saved on the week being reviewed; its three non-negotiables show at the top of the next week. */
export default function WeekReview({ day, initial }: { day: string; initial: { wins: string; notes: string; nonNegotiables: string[] } }) {
  const { call, busy, error } = useSave();
  const [wins, setWins] = useState(initial.wins);
  const [notes, setNotes] = useState(initial.notes);
  const [nn, setNn] = useState([0, 1, 2].map((i) => initial.nonNegotiables[i] ?? ""));
  const [saved, setSaved] = useState(false);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaved(false);
    const ok = await call("PUT", "/api/reviews", { periodType: "week", day, notes, data: { wins, nonNegotiables: nn.filter((x) => x.trim()) } });
    if (ok) setSaved(true);
  };
  return (
    <form className="form panel" onSubmit={save}>
      <label className="fl">What went well, what didn&apos;t<textarea value={wins} onChange={(e) => setWins(e.target.value)} /></label>
      <div className="fl">Next week&apos;s three non-negotiables
        {nn.map((v, i) => (
          <input key={i} value={v} onChange={(e) => setNn((xs) => xs.map((x, j) => (j === i ? e.target.value : x)))} placeholder={`${i + 1}.`} aria-label={`Non-negotiable ${i + 1}`} maxLength={200} />
        ))}
      </div>
      <label className="fl">Notes<textarea value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
      {error && <p className="err" role="alert">{error}</p>}
      <div className="row" style={{ justifyContent: "flex-end" }}>
        {saved && <span className="small muted" role="status">Saved</span>}
        <button className="btn primary" disabled={busy}>{busy ? "Saving…" : "Save review"}</button>
      </div>
    </form>
  );
}
