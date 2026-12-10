"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { useSave } from "@/lib/useSave";

export const AREA_COLOURS = ["#d9583b", "#e3a72f", "#6f8f3a", "#3e6b4f", "#2f7a72", "#d17a8c", "#8e7bb5", "#4f8dbf", "#a8744f", "#5b6b4a"];

export type AreaFormValue = {
  id?: number; key?: string; name: string; shortName: string; colour: string; role: "push" | "steady" | "project"; roleLabel: string;
  scoreNow: number; scoreTarget: number; looksLike: string; goal: string; doneWhen: string;
  targets: string[]; niceToHave: string[]; habits: string[];
};

const lines = (s: string) => s.split("\n").map((x) => x.trim()).filter(Boolean);

export default function AreaForm({ initial }: { initial: AreaFormValue }) {
  const router = useRouter();
  const { call, busy, error } = useSave();
  const [v, setV] = useState(initial);
  const [targets, setTargets] = useState(initial.targets.join("\n"));
  const [nice, setNice] = useState(initial.niceToHave.join("\n"));
  const [habits, setHabits] = useState(initial.habits.join("\n"));
  const set = <K extends keyof AreaFormValue>(k: K, val: AreaFormValue[K]) => setV((x) => ({ ...x, [k]: val }));
  const editing = !!initial.id;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = { ...v, targets: lines(targets), niceToHave: lines(nice), habits: lines(habits) };
    const res = await call(editing ? "PATCH" : "POST", editing ? `/api/areas/${initial.id}` : "/api/areas", body);
    if (res) router.push(`/area/${editing ? initial.key : (res.area as { key: string }).key}`);
  };
  const remove = async () => {
    if (!confirm(`Delete ${initial.name}? Its goals and their logs are deleted too.`)) return;
    if (await call("DELETE", `/api/areas/${initial.id}`)) router.push("/year");
  };

  return (
    <form className="form" onSubmit={save}>
      <div className="two">
        <label className="fl">Name<input value={v.name} onChange={(e) => set("name", e.target.value)} required maxLength={60} /></label>
        <label className="fl">Short name <small>(wheel label, optional)</small><input value={v.shortName} onChange={(e) => set("shortName", e.target.value)} maxLength={20} /></label>
      </div>
      <div className="fl">Colour
        <div className="swatches" role="group" aria-label="Colour">
          {AREA_COLOURS.map((c) => <button type="button" key={c} style={{ background: c }} aria-label={c} aria-pressed={v.colour === c} onClick={() => set("colour", c)} />)}
        </div>
      </div>
      <div className="fl">Role
        <div className="seg" role="group" aria-label="Role">
          {(["push", "steady", "project"] as const).map((r) => (
            <button type="button" key={r} aria-pressed={v.role === r} onClick={() => setV((x) => ({ ...x, role: r, roleLabel: r === "push" ? "Push" : r === "steady" ? "Steady" : x.roleLabel && x.role === "project" ? x.roleLabel : "Project" }))}>
              {r === "push" ? "Push" : r === "steady" ? "Steady" : "Project"}
            </button>
          ))}
        </div>
      </div>
      {v.role === "project" && <label className="fl">Project label<input value={v.roleLabel} onChange={(e) => set("roleLabel", e.target.value)} placeholder="Q1 project" /></label>}
      <ScorePicker label={editing ? "Score now (re-scoring saves to history)" : "Score now"} value={v.scoreNow} colour={v.colour} onChange={(n) => set("scoreNow", n)} />
      <ScorePicker label="Target" value={v.scoreTarget} colour={v.colour} onChange={(n) => set("scoreTarget", n)} />
      <label className="fl">What the target looks like<textarea value={v.looksLike} onChange={(e) => set("looksLike", e.target.value)} /></label>
      <label className="fl">The goal<textarea value={v.goal} onChange={(e) => set("goal", e.target.value)} /></label>
      <label className="fl">Targets <small>(one per line)</small><textarea value={targets} onChange={(e) => setTargets(e.target.value)} /></label>
      <label className="fl">Nice to have <small>(one per line)</small><textarea value={nice} onChange={(e) => setNice(e.target.value)} /></label>
      <label className="fl">Habits that get me there <small>(one per line)</small><textarea value={habits} onChange={(e) => setHabits(e.target.value)} /></label>
      <label className="fl">Done when<textarea value={v.doneWhen} onChange={(e) => set("doneWhen", e.target.value)} /></label>
      {error && <p className="err" role="alert">{error}</p>}
      <div className="spread">
        {editing ? <button type="button" className="btn danger" onClick={remove} disabled={busy}>Delete area</button> : <span />}
        <div className="row">
          <button type="button" className="btn" onClick={() => router.back()}>Cancel</button>
          <button className="btn primary" disabled={busy}>{busy ? "Saving…" : editing ? "Save" : "Create area"}</button>
        </div>
      </div>
    </form>
  );
}

export function ScorePicker({ label, value, colour, onChange }: { label: string; value: number; colour: string; onChange: (n: number) => void }) {
  return (
    <div className="fl">{label}
      <div className="score" role="group" aria-label={label || "Score"}>
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
          <button type="button" key={n} aria-pressed={value === n} style={value === n ? { background: colour } : undefined} onClick={() => onChange(n)}>{n}</button>
        ))}
      </div>
    </div>
  );
}
