"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSave } from "@/lib/useSave";

export default function VisionForm({ initial }: { initial: { title: string; letter: string; sign: string; stats: string; note: string } }) {
  const router = useRouter();
  const { call, busy, error } = useSave();
  const [v, setV] = useState(initial);
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = {
      title: v.title, sign: v.sign, note: v.note,
      letter: v.letter.split(/\n\s*\n/).map((p) => p.replace(/\s*\n\s*/g, " ").trim()).filter(Boolean),
      stats: v.stats.split("\n").map((l) => l.split("|").map((x) => x.trim())).filter((x) => x.length === 2 && x[0] && x[1]),
    };
    if (await call("PUT", "/api/vision", body)) router.push("/year");
  };
  return (
    <form className="form" onSubmit={save}>
      <label className="fl">Title<input value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} maxLength={60} /></label>
      <label className="fl">Letter<textarea value={v.letter} onChange={(e) => setV({ ...v, letter: e.target.value })} style={{ minHeight: 320, fontFamily: "var(--serif)" }} required /></label>
      <label className="fl">Signed<input value={v.sign} onChange={(e) => setV({ ...v, sign: e.target.value })} maxLength={60} /></label>
      <label className="fl">Stats <small>(one per line: number | label, e.g. “€23k | 6-month safety net”)</small><textarea value={v.stats} onChange={(e) => setV({ ...v, stats: e.target.value })} /></label>
      <label className="fl">Footnote<textarea value={v.note} onChange={(e) => setV({ ...v, note: e.target.value })} /></label>
      {error && <p className="err">{error}</p>}
      <div className="row" style={{ justifyContent: "flex-end" }}>
        <button type="button" className="btn" onClick={() => router.back()}>Cancel</button>
        <button className="btn primary" disabled={busy}>{busy ? "Saving…" : "Save letter"}</button>
      </div>
    </form>
  );
}
