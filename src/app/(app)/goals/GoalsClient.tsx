"use client";
import Link from "next/link";
import { useState } from "react";
import { useSave } from "@/lib/useSave";

type Area = { id: number; key: string; name: string; colour: string };
type Goal = {
  id: number; areaId: number; key: string | null; title: string; type: string; period: string;
  targetMin: number | null; targetMax: number | null; unit: string | null; dueDate: string | null;
  niceToHave: boolean; active: boolean; logKind: string | null; tapValue: number | null; shared: boolean;
};
type PartnerGoal = { id: number; title: string; owner: string; active: boolean };

const TYPES = [
  ["count", "Count", "e.g. 2 curiosity sessions a week"],
  ["range", "Range", "e.g. 2–3 gym sessions a week"],
  ["milestone", "Milestone", "done once, by a date"],
  ["boolean", "Yes / no", "e.g. one LinkedIn post a month"],
  ["money", "Money", "a euro amount"],
] as const;
const PERIODS = ["day", "week", "month", "year"] as const;

const target = (g: Goal) => {
  if (g.type === "milestone") return g.dueDate ? `by ${g.dueDate}` : "milestone";
  if (g.type === "boolean") return `once a ${g.period}`;
  const u = g.unit ? ` ${g.unit}` : "";
  const t = g.targetMax != null && g.targetMax !== g.targetMin ? `${g.targetMin ?? 0}–${g.targetMax}` : `${g.targetMin ?? "?"}`;
  return `${g.type === "money" ? "€" : ""}${t}${u} a ${g.period}`;
};

export default function GoalsClient({ areas, goals, partner, partnerShared }: { areas: Area[]; goals: Goal[]; partner: string | null; partnerShared: PartnerGoal[] }) {
  const [editing, setEditing] = useState<Goal | "new" | null>(null);
  const [newArea, setNewArea] = useState<number | null>(null);
  return (
    <>
      {areas.length === 0 && <p className="lede">No areas yet. <Link href="/areas/new">Add your first area</Link> to start setting goals.</p>}
      {areas.map((a) => {
        const gs = goals.filter((g) => g.areaId === a.id);
        return (
          <section key={a.id}>
            <div className="ahead">
              <span className="dot" style={{ background: a.colour }} />
              <h3>{a.name}</h3>
              <Link className="linkbtn sm" href={`/area/${a.key}/edit`}>Edit area</Link>
              <button className="linkbtn sm" onClick={() => { setNewArea(a.id); setEditing("new"); }}>+ Goal</button>
            </div>
            {gs.length ? (
              <ul className="glist">
                {gs.map((g) => (
                  <li key={g.id} className={g.active ? "" : "off"}>
                    <div>
                      <b>{g.title}{g.niceToHave && <span className="tag" style={{ marginLeft: 8 }}>Nice to have</span>}{g.shared && <span className="tog" style={{ marginLeft: 8 }}>Together</span>}</b>
                      <span>{target(g)}{g.logKind ? " · on Today" : ""}{g.active ? "" : " · hidden"}</span>
                    </div>
                    <button className="linkbtn sm" onClick={() => setEditing(g)} aria-label={`Edit ${g.title}`}>Edit</button>
                  </li>
                ))}
              </ul>
            ) : <p className="empty">No goals in this area yet.</p>}
          </section>
        );
      })}
      {partnerShared.length > 0 && (
        <section>
          <div className="ahead">
            <span className="dot tog-dot" />
            <h3>Shared with you</h3>
          </div>
          <ul className="glist">
            {partnerShared.map((g) => (
              <li key={g.id} className={g.active ? "" : "off"}>
                <div>
                  <b>{g.title}<span className="tog" style={{ marginLeft: 8 }}>Together</span></b>
                  <span>{g.owner}&apos;s goal · your logs count toward it too{g.active ? "" : " · hidden"}</span>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
      {editing && (
        <GoalSheet
          partner={partner}
          areas={areas}
          goal={editing === "new" ? null : editing}
          defaultArea={newArea ?? areas[0]?.id}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

function GoalSheet({ areas, goal, defaultArea, onClose, partner }: { areas: Area[]; goal: Goal | null; defaultArea?: number; onClose: () => void; partner: string | null }) {
  const { call, busy, error } = useSave();
  const [v, setV] = useState({
    title: goal?.title ?? "", areaId: goal?.areaId ?? defaultArea ?? 0, type: goal?.type ?? "count", period: goal?.period ?? "week",
    targetMin: goal?.targetMin?.toString() ?? "", targetMax: goal?.targetMax?.toString() ?? "", unit: goal?.unit ?? "",
    dueDate: goal?.dueDate ?? "", niceToHave: goal?.niceToHave ?? false, active: goal?.active ?? true,
    logKind: goal?.logKind ?? "", tapValue: goal?.tapValue?.toString() ?? "", shared: goal?.shared ?? false,
  });
  const set = (k: keyof typeof v, val: unknown) => setV((x) => ({ ...x, [k]: val }));
  const n = (s: string) => (s.trim() === "" ? null : Number(s));
  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const body = {
      title: v.title, areaId: Number(v.areaId), type: v.type, period: v.type === "milestone" ? "year" : v.period,
      targetMin: n(v.targetMin), targetMax: v.type === "range" ? n(v.targetMax) : null, unit: v.unit,
      dueDate: v.dueDate || null, niceToHave: v.niceToHave, active: v.active,
      logKind: v.logKind || null, tapValue: n(v.tapValue), shared: v.shared,
    };
    if (await call(goal ? "PATCH" : "POST", goal ? `/api/goals/${goal.id}` : "/api/goals", body)) onClose();
  };
  const remove = async () => {
    if (!goal || !confirm(`Delete "${goal.title}" and all its logs? To keep the history, untick "Active" instead.`)) return;
    if (await call("DELETE", `/api/goals/${goal.id}`)) onClose();
  };
  const hasTarget = v.type === "count" || v.type === "range" || v.type === "money";

  return (
    <div className="scrim" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="gs-h" onClick={(e) => e.stopPropagation()} style={{ maxHeight: "92dvh", overflowY: "auto" }}>
        <h3 id="gs-h">{goal ? "Edit goal" : "New goal"}</h3>
        <form className="form" onSubmit={save} style={{ marginTop: 12 }}>
          <label className="fl">Title<input value={v.title} onChange={(e) => set("title", e.target.value)} required maxLength={120} autoFocus={!goal} /></label>
          <label className="fl">Area
            <select value={v.areaId} onChange={(e) => set("areaId", Number(e.target.value))}>
              {areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </label>
          <label className="fl">Type
            <select value={v.type} onChange={(e) => set("type", e.target.value)}>
              {TYPES.map(([k, l, hint]) => <option key={k} value={k}>{l}: {hint}</option>)}
            </select>
          </label>
          {v.type !== "milestone" && (
            <div className="fl">Period
              <div className="seg" role="group" aria-label="Period">
                {PERIODS.map((p) => <button type="button" key={p} aria-pressed={v.period === p} onClick={() => set("period", p)}>{p[0].toUpperCase() + p.slice(1)}</button>)}
              </div>
            </div>
          )}
          {hasTarget && (
            <div className="three">
              <label className="fl">{v.type === "range" ? "From" : "Target"}<input inputMode="decimal" value={v.targetMin} onChange={(e) => set("targetMin", e.target.value)} /></label>
              {v.type === "range" && <label className="fl">To<input inputMode="decimal" value={v.targetMax} onChange={(e) => set("targetMax", e.target.value)} /></label>}
              <label className="fl">Unit<input value={v.unit} onChange={(e) => set("unit", e.target.value)} placeholder="sessions, km, min" /></label>
            </div>
          )}
          {v.type === "milestone" && <label className="fl">Due date<input type="date" value={v.dueDate} onChange={(e) => set("dueDate", e.target.value)} /></label>}
          {(v.type === "count" || v.type === "range") && (
            <div className="two">
              <label className="fl">On Today
                <select value={v.logKind} onChange={(e) => set("logKind", e.target.value)}>
                  <option value="">Not on Today</option>
                  <option value="tap">One tap</option>
                  <option value="minutes">Pick minutes</option>
                  <option value="run">Distance + time</option>
                </select>
              </label>
              {v.logKind === "tap" || v.logKind === "minutes" ? (
                <label className="fl">{v.logKind === "minutes" ? "Default minutes" : "Value per tap"}<input inputMode="decimal" value={v.tapValue} onChange={(e) => set("tapValue", e.target.value)} placeholder="1" /></label>
              ) : <span />}
            </div>
          )}
          <label className="row small"><input type="checkbox" className="ck" checked={v.niceToHave} onChange={(e) => set("niceToHave", e.target.checked)} /> Nice to have</label>
          {partner && (
            <label className="row small"><input type="checkbox" className="ck" checked={v.shared} onChange={(e) => set("shared", e.target.checked)} /> Together with {partner} (shows on both Todays; either of you can log it)</label>
          )}
          <label className="row small"><input type="checkbox" className="ck" checked={v.active} onChange={(e) => set("active", e.target.checked)} /> Active (untick to hide but keep its history)</label>
          {v.unit === "min" && <p className="small muted" style={{ margin: 0 }}>Goals measured in “min” add up the minutes logged; everything else counts logs.</p>}
          {error && <p className="err" role="alert">{error}</p>}
          <div className="spread">
            {goal ? <button type="button" className="btn danger" onClick={remove} disabled={busy}>Delete</button> : <span />}
            <div className="row">
              <button type="button" className="btn" onClick={onClose}>Cancel</button>
              <button className="btn primary" disabled={busy}>{busy ? "Saving…" : "Save"}</button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
