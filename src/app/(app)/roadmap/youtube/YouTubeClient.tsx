"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { send, uid } from "@/lib/sync";
import { VIDEO_KINDS, VIDEO_STAGES, VIDEO_STAGE_LABEL, type VideoKind, type VideoStage } from "@/lib/youtube-plan";
import type { VideoView, YtStageView } from "@/lib/youtube";
import c from "./youtube.module.css";

const STAGE_COL: Record<VideoStage, string> = { idea: "#dfe7d2", script: "#cfdbe6", film: "#d6e6bd", edit: "#f4d98e", published: "#e3a72f" };
const STAGE_HINT: Record<VideoStage, string> = {
  idea: "Anything worth filming. Add from here or the + button.",
  script: "An outline: the opening, 3–5 moments, the ending.",
  film: "Shot list ready, or out filming.",
  edit: "First cut, then one tidy pass.",
  published: "Online. Each one counts toward the year.",
};
const fmtMonth = (ym: string) => new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${ym}-01T00:00:00Z`));
const fmtDay = (iso: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
const pad = (n: number) => String(n).padStart(2, "0");

type Props = {
  stages: YtStageView[]; current: YtStageView | null; today: string; year: number;
  videos: VideoView[]; published: number; planByNow: number; planYear: number; hasGoal: boolean;
  view: "pipeline" | "roadmap";
};

export default function YouTubeClient(p: Props) {
  const router = useRouter();
  const [view, setView] = useState(p.view);
  const [vids, setVids] = useState(p.videos);
  useEffect(() => setVids(p.videos), [p.videos]);
  const [edit, setEdit] = useState<VideoView | null>(null);

  const switchView = (v: "pipeline" | "roadmap") => {
    setView(v);
    window.history.replaceState(null, "", v === "roadmap" ? "?view=roadmap" : location.pathname);
  };

  const byStage = (st: VideoStage) => vids.filter((v) => v.stage === st);
  const inProgress = vids.filter((v) => v.stage !== "idea" && v.stage !== "published").length;
  const ahead = p.published - p.planByNow;

  const move = async (v: VideoView, stage: VideoStage) => {
    setVids((l) => l.map((x) => (x.id === v.id ? { ...x, stage, publishedOn: stage === "published" ? x.publishedOn ?? p.today : null } : x)));
    if (await send({ method: "PATCH", url: `/api/videos/${v.id}`, body: { stage } })) router.refresh();
  };

  return (
    <main>
      <section className="page-hero">
        <div className="wrap">
          <p className="eyebrow"><Link href="/roadmap">Roadmaps</Link> · YouTube</p>
          <h1>{p.published} of {p.planYear} videos<span className={c.yr}> in {p.year}</span></h1>
          <p>
            A lifestyle channel: travels, daily life, what you&apos;re reading, life updates, slow living and wandering around cities.{" "}
            {p.planByNow === 0
              ? "Your plan has Postcard 01 online by 31 March, then about one a month."
              : ahead >= 0
                ? `Your plan has ${p.planByNow} online by the end of this month: ${ahead > 0 ? `${ahead} ahead.` : "on track."}`
                : `Your plan has ${p.planByNow} online by the end of this month: ${-ahead} behind.`}
          </p>
          <div className="kpis">
            <div className="kpi"><b>{p.published}</b><span>published in {p.year}</span></div>
            <div className="kpi"><b>{p.planByNow}</b><span>plan by end of month</span></div>
            <div className="kpi"><b>{inProgress}</b><span>in progress</span></div>
            <div className="kpi"><b>{byStage("idea").length}</b><span>ideas waiting</span></div>
          </div>
          <div className={c.seg} role="tablist" aria-label="View">
            <button role="tab" aria-selected={view === "pipeline"} onClick={() => switchView("pipeline")}>Pipeline</button>
            <button role="tab" aria-selected={view === "roadmap"} onClick={() => switchView("roadmap")}>Roadmap</button>
          </div>
        </div>
      </section>

      {p.current && (
        <section className="sec" style={{ paddingBottom: 0 }}>
          <button className={`wrap ${c.now}`} onClick={() => switchView("roadmap")}>
            <span className={c.nowNum}>{p.current.n}</span>
            <span>
              <small>Roadmap stage {p.current.n} · planned by {fmtMonth(p.current.by)}{p.current.late ? " · running late" : ""}</small>
              <b>{p.current.title}</b>
            </span>
            <span aria-hidden="true" className={c.arrow}>→</span>
          </button>
        </section>
      )}

      {view === "pipeline"
        ? <Pipeline vids={vids} setVids={setVids} byStage={byStage} move={move} onEdit={setEdit} hasGoal={p.hasGoal} />
        : <Roadmap stages={p.stages} />}

      {edit && <EditSheet v={edit} today={p.today} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); router.refresh(); }} />}
    </main>
  );
}

function Pipeline({ vids, setVids, byStage, move, onEdit, hasGoal }: {
  vids: VideoView[]; setVids: (f: (l: VideoView[]) => VideoView[]) => void; byStage: (s: VideoStage) => VideoView[];
  move: (v: VideoView, s: VideoStage) => void; onEdit: (v: VideoView) => void; hasGoal: boolean;
}) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<VideoKind | null>(null);
  const add = async () => {
    const t = title.trim();
    if (!t) return;
    const clientId = uid();
    setVids((l) => [...l, { id: -Date.now(), userId: 0, title: t, stage: "idea", kind, note: null, url: null, publishedOn: null, logId: null, clientId, stageAt: new Date(), createdAt: new Date(), entry: null }]);
    setTitle("");
    if (await send({ method: "POST", url: "/api/videos", body: { title: t, kind, clientId } })) router.refresh();
  };

  return (
    <section className="sec" style={{ paddingBottom: 40 }}>
      <div className="wrap">
        <ol className={c.flow} aria-label="Pipeline stages">
          {VIDEO_STAGES.map((st) => (
            <li key={st} style={{ ["--c" as string]: STAGE_COL[st] }}>
              <a href={`#col-${st}`}><b>{byStage(st).length}</b><span>{VIDEO_STAGE_LABEL[st]}</span></a>
            </li>
          ))}
        </ol>
        {!hasGoal && <p className="small muted">You have no “video” goal, so publishing here won&apos;t count toward a year goal. Add one on Goals to track it.</p>}
        <div className={c.board}>
          {VIDEO_STAGES.map((st, i) => {
            const list = byStage(st);
            const next = VIDEO_STAGES[i + 1];
            const prev = VIDEO_STAGES[i - 1];
            const shown = st === "published" ? [...list].sort((a, b) => (b.entry ?? 0) - (a.entry ?? 0)) : list;
            return (
              <div key={st} id={`col-${st}`} className={c.col} style={{ ["--c" as string]: STAGE_COL[st] }}>
                <header><b>{st === "idea" ? "Idea inbox" : VIDEO_STAGE_LABEL[st]}</b><span>{list.length}</span></header>
                <p className={c.hint}>{STAGE_HINT[st]}</p>
                {st === "idea" && (
                  <form className={c.add} onSubmit={(e) => { e.preventDefault(); add(); }}>
                    <input className="inp" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="A video idea…" aria-label="New video idea" maxLength={120} />
                    <div className={c.kinds}>
                      {(Object.keys(VIDEO_KINDS) as VideoKind[]).filter((k) => k !== "other").map((k) => (
                        <button type="button" key={k} aria-pressed={kind === k} onClick={() => setKind(kind === k ? null : k)}>{VIDEO_KINDS[k]}</button>
                      ))}
                    </div>
                    <button className="btn primary sm" disabled={!title.trim()}>Add idea</button>
                  </form>
                )}
                {shown.map((v) => (
                  <article key={v.id} className={c.card}>
                    <button className={c.cardMain} onClick={() => v.id > 0 && onEdit(v)}>
                      {v.entry != null && <span className={c.entry}>Entry {pad(v.entry)}</span>}
                      <b>{v.title}</b>
                      <span className={c.meta}>
                        {v.kind && <i>{VIDEO_KINDS[v.kind as VideoKind] ?? v.kind}</i>}
                        {v.stage === "published" && v.publishedOn && <span>{fmtDay(v.publishedOn)}</span>}
                        {v.note && <span className={c.noteDot} title="Has notes">notes</span>}
                      </span>
                    </button>
                    {v.id > 0 && (
                      <div className={c.moves}>
                        {prev && <button aria-label={`Back to ${VIDEO_STAGE_LABEL[prev]}`} onClick={() => move(v, prev)}>←</button>}
                        {next && <button className={c.fwd} onClick={() => move(v, next)}>{next === "published" ? "Publish ✓" : `${VIDEO_STAGE_LABEL[next]} →`}</button>}
                        {v.url && <a href={v.url} target="_blank" rel="noreferrer" className={c.watch}>Watch ↗</a>}
                      </div>
                    )}
                  </article>
                ))}
                {!list.length && st !== "idea" && <p className={c.empty}>Nothing here yet.</p>}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Roadmap({ stages }: { stages: YtStageView[] }) {
  const router = useRouter();
  const [done, setDone] = useState(() => new Set(stages.flatMap((s) => s.doneKeys)));
  useEffect(() => setDone(new Set(stages.flatMap((s) => s.doneKeys))), [stages]);
  const tick = async (key: string, on: boolean) => {
    setDone((d) => { const n = new Set(d); if (on) n.add(key); else n.delete(key); return n; });
    if (await send({ method: "PUT", url: "/api/youtube", body: { key, done: on } })) router.refresh();
  };
  return (
    <>
      <section className="sec">
        <div className="wrap panel">
          <h3 style={{ marginBottom: 6 }}>How this works</h3>
          <p className="small muted" style={{ margin: 0 }}>
            Eight stages, from setting up the channel to the 12th video. Each ends with one thing to ship. The month on each stage is
            when your plan has it done (Postcard 01 by 31 March, 5 videos by June, 12 by December); a stage past its month shows as
            running late. Moving a video to Published in the pipeline logs it on the Month checklist and your Creativity goal.
          </p>
        </div>
      </section>
      <section className="sec" style={{ paddingBottom: 40 }}>
        <div className="wrap">
          <h2>Stages</h2>
          <div className="sprints">
            {stages.map((st) => {
              const ticked = st.steps.filter((x) => done.has(x.key)).length + (done.has(st.ship.key) ? 1 : 0);
              const pct = (ticked / (st.steps.length + 1)) * 100;
              return (
                <details key={st.key} className={`sprint ${st.status}`} open={st.status === "current"}>
                  <summary>
                    <span className="num" style={{ background: st.status === "done" ? "#e3a72f" : "#f4d98e" }}>{st.n}</span>
                    <span className="ttl">
                      <b>{st.title}</b>
                      <span>{ticked} of {st.steps.length + 1} ticked</span>
                      <span className="bar"><i style={{ width: `${pct}%` }} /></span>
                    </span>
                    <span className="when">
                      {st.status === "done" ? "Done ✓" : fmtMonth(st.by)}
                      {st.status === "current" && <><br />{st.late ? <span className={c.late}>Late</span> : "Now"}</>}
                    </span>
                  </summary>
                  <div className="sbody">
                    <p style={{ margin: "10px 0 0" }}>{st.goal}</p>
                    <h4>Steps</h4>
                    {st.steps.map((x) => (
                      <div key={x.key} className={`ln${done.has(x.key) ? " done" : ""}`}>
                        <label className="lab"><input type="checkbox" className="ck" checked={done.has(x.key)} onChange={(e) => tick(x.key, e.target.checked)} /><span>{x.label}</span></label>
                      </div>
                    ))}
                    <h4>Ship it</h4>
                    <div className={`ln${done.has(st.ship.key) ? " done" : ""}`}>
                      <label className="lab"><input type="checkbox" className="ck" checked={done.has(st.ship.key)} onChange={(e) => tick(st.ship.key, e.target.checked)} /><span><b>{st.ship.title}</b></span></label>
                    </div>
                    <p className="small muted" style={{ margin: "2px 0 0 30px" }}>{st.ship.detail}</p>
                  </div>
                </details>
              );
            })}
          </div>
        </div>
      </section>
    </>
  );
}

function EditSheet({ v, today, onClose, onSaved }: { v: VideoView; today: string; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState({ title: v.title, kind: v.kind ?? "", note: v.note ?? "", url: v.url ?? "", stage: v.stage as VideoStage, publishedOn: v.publishedOn ?? today });
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", esc); return () => window.removeEventListener("keydown", esc);
  }, [onClose]);
  const save = async () => {
    if (!f.title.trim()) return;
    setBusy(true);
    const body: Record<string, unknown> = { title: f.title, kind: f.kind || null, note: f.note, url: f.url };
    if (f.stage !== v.stage || (f.stage === "published" && f.publishedOn !== v.publishedOn)) { body.stage = f.stage; body.publishedOn = f.publishedOn; }
    await send({ method: "PATCH", url: `/api/videos/${v.id}`, body });
    setBusy(false); onSaved();
  };
  const remove = async () => {
    if (!window.confirm(`Delete “${v.title}”?${v.stage === "published" ? " It also comes off your published count." : ""}`)) return;
    setBusy(true);
    await send({ method: "DELETE", url: `/api/videos/${v.id}` });
    setBusy(false); onSaved();
  };
  return (
    <div className="scrim" onClick={onClose}>
      <form className={`sheet ${c.sheet}`} onClick={(e) => e.stopPropagation()} onSubmit={(e) => { e.preventDefault(); save(); }} role="dialog" aria-label="Edit video">
        <h3>{v.entry != null ? `Entry ${pad(v.entry)}` : "Video"}</h3>
        <label><span>Title</span><input className="inp" value={f.title} maxLength={120} onChange={(e) => setF({ ...f, title: e.target.value })} /></label>
        <label><span>Kind</span>
          <select className="inp" value={f.kind} onChange={(e) => setF({ ...f, kind: e.target.value })}>
            <option value="">–</option>
            {(Object.keys(VIDEO_KINDS) as VideoKind[]).map((k) => <option key={k} value={k}>{VIDEO_KINDS[k]}</option>)}
          </select>
        </label>
        <label><span>Stage</span>
          <select className="inp" value={f.stage} onChange={(e) => setF({ ...f, stage: e.target.value as VideoStage })}>
            {VIDEO_STAGES.map((s) => <option key={s} value={s}>{VIDEO_STAGE_LABEL[s]}</option>)}
          </select>
        </label>
        {f.stage === "published" && <>
          <label><span>Published on</span><input className="inp" type="date" value={f.publishedOn} onChange={(e) => setF({ ...f, publishedOn: e.target.value })} /></label>
          <label><span>YouTube link</span><input className="inp" inputMode="url" placeholder="https://youtu.be/…" value={f.url} onChange={(e) => setF({ ...f, url: e.target.value })} /></label>
        </>}
        <label><span>Notes: outline, shot list, music</span><textarea className="inp" rows={5} value={f.note} maxLength={2000} onChange={(e) => setF({ ...f, note: e.target.value })} /></label>
        <div className="actions">
          <button type="button" className="btn danger" disabled={busy} onClick={remove} style={{ marginRight: "auto" }}>Delete</button>
          <button type="button" className="btn" onClick={onClose}>Cancel</button>
          <button className="btn primary" disabled={busy || !f.title.trim()}>{busy ? "Saving…" : "Save"}</button>
        </div>
      </form>
    </div>
  );
}
