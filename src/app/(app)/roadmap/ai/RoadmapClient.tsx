"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { send } from "@/lib/sync";
import { useSave } from "@/lib/useSave";
import type { SprintView } from "@/lib/roadmap";
import Link from "next/link";
import ResourceList from "@/components/ResourceList";
import { RESOURCES, itemLabel } from "@/lib/resources";

const TIER_COL: Record<number, string> = { 1: "#d6e6bd", 2: "#cfdbe6", 3: "#f4d98e", 4: "#ebc2a2" };
const fmtDate = (iso: string | null) => iso ? new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`)) : "";
const fmtDay = (iso: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));

type Radar = { id: number; day: string; tool: string; verdict: "adopt" | "watch" | "skip"; note: string | null };

export default function RoadmapClient(props: {
  sprints: SprintView[]; tierOrder: number[]; interleave: boolean; custom: boolean; pace: number;
  totals: { planKnown: number; done: number; loggedMinutes: number; unknownItemSprints: number };
  pythonSpread: boolean;
  end2027: { seq: number; title: string } | null; radar: Radar[]; streakWeeks: boolean[]; streak: number; started: boolean; start: string;
}) {
  const router = useRouter();
  const [sprints, setSprints] = useState(props.sprints);
  useEffect(() => setSprints(props.sprints), [props.sprints]); // reorder/reflow after a settings change
  const settings = useSave();
  const evalFirst = props.tierOrder.indexOf(3) < props.tierOrder.indexOf(2);
  const current = sprints.find((s) => s.status === "current");

  const patchSprint = (id: number, f: (s: SprintView) => SprintView) => setSprints((xs) => xs.map((x) => (x.id === id ? f(x) : x)));
  const toggleItem = async (sp: SprintView, itemId: number, done: boolean) => {
    patchSprint(sp.id, (x) => ({ ...x, items: x.items.map((i) => (i.id === itemId ? { ...i, done } : i)) }));
    if (await send({ method: "PATCH", url: `/api/roadmap/items/${itemId}`, body: { done } })) router.refresh();
  };
  const ship = async (sp: SprintView, field: "projectDone" | "articleDone", done: boolean, url?: string) => {
    const urlField = field === "projectDone" ? "projectUrl" : "articleUrl";
    patchSprint(sp.id, (x) => ({ ...x, [field]: done, ...(url !== undefined ? { [urlField]: url || null } : {}) }));
    if (await send({ method: "PATCH", url: `/api/roadmap/sprints/${sp.id}`, body: { [field]: done, ...(url !== undefined ? { [urlField]: url } : {}) } })) router.refresh();
  };
  const park = async (sp: SprintView) => {
    if (await send({ method: "PATCH", url: `/api/roadmap/sprints/${sp.id}`, body: { parked: !sp.parked } })) router.refresh();
  };

  let lastTier = -1;
  return (
    <main>
      <section className="page-hero">
        <div className="wrap">
          <p className="eyebrow"><Link href="/roadmap">Roadmaps</Link> · AI Engineering</p>
          <h1>{current ? `Sprint ${current.seq}: ${current.title}` : "Roadmap complete"}</h1>
          <p>
            {props.started ? "" : `Starts Monday ${fmtDay(props.start)}. `}
            {current?.forecastEnd ? `At ${props.pace} sprint hours a week this sprint ends around ${fmtDate(current.forecastEnd)}. ` : ""}
            {props.end2027 ? `2027 ends at sprint ${props.end2027.seq} (${props.end2027.title}).` : ""}
          </p>
          <div className="navrow"><Link href="/resources">Resources for every item</Link></div>
          <div className="kpis">
            <div className="kpi"><b>{Math.round(props.totals.done)} h</b><span>done of ~{Math.round(props.totals.planKnown)} h planned</span></div>
            <div className="kpi"><b>{(props.totals.loggedMinutes / 60).toFixed(1)} h</b><span>study time logged</span></div>
            <div className="kpi"><b>{sprints.filter((s) => s.status === "done").length}</b><span>sprints finished</span></div>
            <div className="kpi"><b>{props.streak}</b><span>week radar streak</span></div>
          </div>
        </div>
      </section>

      <section className="sec">
        <div className="wrap cards2">
          <div className="panel">
            <h3 style={{ marginBottom: 6 }}>Order and pace</h3>
            <p className="small muted" style={{ marginTop: 0 }}>Azure and evaluation are both top priority for the new job. “Alternate” takes one Azure sprint, then one evaluation sprint, so both move forward in 2027. Every choice reflows the forecasts.</p>
            <div className="seg" role="group" aria-label="Order after Tier 1">
              <button aria-pressed={!props.custom && props.interleave} disabled={settings.busy} onClick={() => settings.call("PUT", "/api/roadmap/settings", { interleave: true, tierOrder: [1, 2, 3, 4] })}>Alternate</button>
              <button aria-pressed={!props.custom && !props.interleave && !evalFirst} disabled={settings.busy} onClick={() => settings.call("PUT", "/api/roadmap/settings", { interleave: false, tierOrder: [1, 2, 3, 4] })}>Azure first</button>
              <button aria-pressed={!props.custom && !props.interleave && evalFirst} disabled={settings.busy} onClick={() => settings.call("PUT", "/api/roadmap/settings", { interleave: false, tierOrder: [1, 3, 2, 4] })}>Evaluation first</button>
            </div>
            {props.custom && <p className="small muted" style={{ margin: "8px 0 0" }}>Using your chosen order: S1, S2, then Azure and evaluation alternating, then S3–S5 and Tier 4. Picking an option above replaces it.</p>}
            <div className="row" style={{ marginTop: 14 }}>
              <span className="small muted">Python</span>
              <div className="seg" role="group" aria-label="Python study">
                <button aria-pressed={props.pythonSpread} disabled={settings.busy} onClick={() => settings.call("PUT", "/api/roadmap/settings", { pythonSpread: true })}>Spread out</button>
                <button aria-pressed={!props.pythonSpread} disabled={settings.busy} onClick={() => settings.call("PUT", "/api/roadmap/settings", { pythonSpread: false })}>One block</button>
              </div>
            </div>
            {props.pythonSpread && <p className="small muted" style={{ margin: "6px 0 0" }}>One Python topic rides along in each of the next five sprints, and the llm-call-kit project and article come right after them.</p>}
            <div className="row" style={{ marginTop: 14 }}>
              <span className="small muted">Sprint hours a week</span>
              <div className="seg" role="group" aria-label="Sprint hours per week">
                {[3, 4, 5].map((h) => <button key={h} aria-pressed={props.pace === h} disabled={settings.busy} onClick={() => settings.call("PUT", "/api/roadmap/settings", { pace: h })}>{h} h</button>)}
              </div>
            </div>
            {settings.error && <p className="err">{settings.error}</p>}
            {props.totals.unknownItemSprints > 0 && (
              <p className="small muted" style={{ marginBottom: 0 }}>In Tier 4 the reading is optional: each sprint is its small project and article, so Tier 4 dates count those hours only.</p>
            )}
          </div>
          <RadarPanel radar={props.radar} streakWeeks={props.streakWeeks} />
        </div>
      </section>

      <section className="sec" style={{ paddingBottom: 40 }}>
        <div className="wrap">
          <h2>Sprints</h2>
          <div className="sprints">
            {sprints.map((sp) => {
              const head = sp.tier !== lastTier && !sp.parked ? <p className="tierhead">Tier {sp.tier} · {sp.tierName}</p> : null;
              if (!sp.parked) lastTier = sp.tier;
              const pct = sp.planHours ? Math.min(100, (sp.doneHours / sp.planHours) * 100) : (sp.projectDone ? 50 : 0) + (sp.articleDone ? 20 : 0);
              return (
                <div key={sp.id}>
                  {head}
                  <details className={`sprint ${sp.status}`} open={sp.status === "current"}>
                    <summary>
                      <span className="num" style={{ background: TIER_COL[sp.tier] }}>{sp.parked ? "–" : sp.seq}</span>
                      <span className="ttl">
                        <b>{sp.title}</b>
                        <span>{sp.planHours != null ? `${Math.round(sp.doneHours)} / ${sp.planHours} h` : `${Math.round(sp.doneHours)} h done`}{sp.loggedMinutes ? ` · ${(sp.loggedMinutes / 60).toFixed(1)} h logged` : ""}{sp.project?.repo ? ` · ${sp.project.repo}` : ""}</span>
                        <span className="bar"><i style={{ width: `${pct}%` }} /></span>
                      </span>
                      <span className="when">{sp.status === "done" ? "Done ✓" : sp.status === "parked" ? "Parked" : fmtDate(sp.forecastEnd)}{sp.status === "current" && <><br />Now</>}</span>
                    </summary>
                    <div className="sbody">
                      {sp.goal && <p style={{ margin: "10px 0 0" }}>{sp.goal}</p>}
                      <h4>Study</h4>
                      {sp.items.map((i) => (
                        <div key={i.id}>
                          <div className={`ln${i.done ? " done" : ""}`}>
                            <label className="lab"><input type="checkbox" className="ck" checked={i.done} onChange={(e) => toggleItem(sp, i.id, e.target.checked)} /><span>{i.python && <span className="pytag">Python</span>}{itemLabel(i.key, i.label)}</span></label>
                            <span className="small muted" style={{ whiteSpace: "nowrap" }}>{i.hours != null ? `${i.hours} h` : ""}{i.url && <> · <a href={i.url} target="_blank" rel="noreferrer">link</a></>}</span>
                          </div>
                          {RESOURCES[i.key]?.length ? (
                            <details className="res-in">
                              <summary>{RESOURCES[i.key].length} resources</summary>
                              <ResourceList items={RESOURCES[i.key]} compact />
                            </details>
                          ) : null}
                        </div>
                      ))}
                      <Ship label="Project" sub={sp.project ? `${sp.project.title ?? ""}${sp.project.repo ? ` (${sp.project.repo})` : ""}` : "Project"} hours={sp.projectHours}
                        done={sp.projectDone} url={sp.projectUrl} detail={sp.project?.detail} acceptance={sp.project?.acceptance}
                        onToggle={(d, u) => ship(sp, "projectDone", d, u)} doneWord="Shipped" />
                      <Ship label="Article" sub={sp.article?.title ?? "Article"} hours={sp.articleHours}
                        done={sp.articleDone} url={sp.articleUrl} detail={sp.article?.detail} acceptance={sp.article?.acceptance}
                        onToggle={(d, u) => ship(sp, "articleDone", d, u)} doneWord="Published" />
                      {sp.note && <p className="small muted">{sp.note}</p>}
                      <div className="row" style={{ marginTop: 12 }}>
                        <button className="linkbtn sm" onClick={() => park(sp)}>{sp.parked ? "Unpark" : "Park this sprint"}</button>
                      </div>
                    </div>
                  </details>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </main>
  );
}

function Ship({ label, sub, hours, done, url, detail, acceptance, onToggle, doneWord }: {
  label: string; sub: string; hours: number; done: boolean; url: string | null; detail?: string; acceptance?: string[];
  onToggle: (done: boolean, url?: string) => void; doneWord: string;
}) {
  const [u, setU] = useState(url ?? "");
  return (
    <>
      <h4>{label} · {hours} h</h4>
      <p style={{ margin: "0 0 4px", fontWeight: 700 }}>{sub}</p>
      {detail && <p className="small muted" style={{ margin: 0 }}>{detail}</p>}
      {acceptance?.length ? <ul className="acc">{acceptance.map((a) => <li key={a}>{a}</li>)}</ul> : null}
      <div className="ship">
        <label className="row small"><input type="checkbox" className="ck" checked={done} onChange={(e) => onToggle(e.target.checked, u)} /> {doneWord}</label>
        <input type="url" placeholder="https://…" value={u} onChange={(e) => setU(e.target.value)} onBlur={() => u !== (url ?? "") && onToggle(done, u)} aria-label={`${label} link`} />
      </div>
    </>
  );
}

function RadarPanel({ radar, streakWeeks }: { radar: Radar[]; streakWeeks: boolean[] }) {
  const { call, busy, error } = useSave();
  const [tool, setTool] = useState("");
  const [verdict, setVerdict] = useState<Radar["verdict"]>("watch");
  const [note, setNote] = useState("");
  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (await call("POST", "/api/roadmap/radar", { tool, verdict, note })) { setTool(""); setNote(""); }
  };
  return (
    <div className="panel">
      <h3 style={{ marginBottom: 6 }}>Weekly radar</h3>
      <p className="small muted" style={{ marginTop: 0 }}>1 h a week: 15 min news, 35 min trying one tool on a real task, 10 min for a verdict.</p>
      <div className="streak" aria-label="Last 8 weeks">{streakWeeks.map((on, i) => <i key={i} className={on ? "on" : ""} title={on ? "Logged" : "Missed"} />)}</div>
      <form className="form" onSubmit={add} style={{ marginTop: 12 }}>
        <label className="fl">Tool<input value={tool} onChange={(e) => setTool(e.target.value)} required maxLength={120} placeholder="What did you try?" /></label>
        <div className="seg" role="group" aria-label="Verdict">
          {(["adopt", "watch", "skip"] as const).map((v) => <button type="button" key={v} aria-pressed={verdict === v} onClick={() => setVerdict(v)}>{v[0].toUpperCase() + v.slice(1)}</button>)}
        </div>
        <label className="fl">Note<input value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} placeholder="Why" /></label>
        {error && <p className="err">{error}</p>}
        <div className="row" style={{ justifyContent: "flex-end" }}><button className="btn primary" disabled={busy}>Log verdict</button></div>
      </form>
      {radar.length > 0 && (
        <ul className="radar">
          {radar.slice(0, 8).map((r) => (
            <li key={r.id}>
              <span className={`verdict ${r.verdict}`}>{r.verdict}</span>
              <span><b>{r.tool}</b>{r.note && <span className="small muted"> · {r.note}</span>}</span>
              <span className="small muted">{fmtDay(r.day)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
