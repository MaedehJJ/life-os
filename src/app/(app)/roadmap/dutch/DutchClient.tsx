"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { send } from "@/lib/sync";
import { DUTCH_LEVELS } from "@/lib/dutch-plan";
import type { DutchStageView } from "@/lib/dutch-roadmap";

const LEVEL_COL = { A1: "#cfdbe6", A2: "#d6e6bd" } as const;
const fmtMonth = (iso: string | null) => iso ? new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`)) : "";
const fmtDay = (iso: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));

export default function DutchClient(props: {
  stages: DutchStageView[]; current: DutchStageView | null; pace: number; totalMinutes: number;
  a1End: string | null; a2End: string | null; started: boolean; start: string;
}) {
  const router = useRouter();
  const [done, setDone] = useState(() => new Set(props.stages.flatMap((s) => s.doneKeys)));
  useEffect(() => setDone(new Set(props.stages.flatMap((s) => s.doneKeys))), [props.stages]);
  const tick = async (key: string, on: boolean) => {
    setDone((d) => { const n = new Set(d); if (on) n.add(key); else n.delete(key); return n; });
    if (await send({ method: "PUT", url: "/api/dutch", body: { key, done: on } })) router.refresh();
  };
  const cur = props.current;
  const finished = props.stages.filter((s) => s.status === "done").length;
  const when = (v: string | null) => (v === "done" ? "Done ✓" : fmtMonth(v));
  let lastLevel = "";

  return (
    <main>
      <section className="page-hero">
        <div className="wrap">
          <p className="eyebrow"><Link href="/roadmap">Roadmaps</Link> · Dutch</p>
          <h1>{cur ? `Stage ${cur.n}: ${cur.title}` : "A2 reached"}</h1>
          <p>
            {props.started ? "" : `Starts Monday ${fmtDay(props.start)}. `}
            At about {+props.pace.toFixed(1)} h a week, A1 lands around {when(props.a1End)} and A2 around {when(props.a2End)}.
            That already allows about one week in seven for trips and missed weeks; Duolingo isn&apos;t counted.
          </p>
          <div className="kpis">
            <div className="kpi"><b>{(props.totalMinutes / 60).toFixed(1)} h</b><span>Dutch study logged</span></div>
            <div className="kpi"><b>{finished} / {props.stages.length}</b><span>stages finished</span></div>
            <div className="kpi"><b>{when(props.a1End) || "–"}</b><span>A1 forecast (≈ 100 h)</span></div>
            <div className="kpi"><b>{when(props.a2End) || "–"}</b><span>A2 forecast (≈ 220 h)</span></div>
          </div>
        </div>
      </section>

      <section className="sec">
        <div className="wrap panel">
          <h3 style={{ marginBottom: 6 }}>How this works</h3>
          <p className="small muted" style={{ margin: 0 }}>
            Twelve stages, from total beginner to A1 and on to A2. Each stage has its study topics and ends with one task in real
            life, the way each AI sprint ends with a project. Dutch minutes you log on Today or with <code>/dutch 30</code> count toward
            the current stage; tick the topics as you finish them. A stage is done when its topics and its task are ticked. This is
            separate from the <a href="/roadmap/ai">AI Engineering roadmap</a>: nothing here moves its forecast. Links for every topic are on{" "}
            <a href="/resources">Resources</a>, and your weekly target is on the <a href="/area/dutch">Dutch</a> page.
          </p>
        </div>
      </section>

      <section className="sec" style={{ paddingBottom: 40 }}>
        <div className="wrap">
          <h2>Stages</h2>
          <div className="sprints">
            {props.stages.map((st) => {
              const head = st.level !== lastLevel ? <p className="tierhead">{st.level} · {DUTCH_LEVELS[st.level]}</p> : null;
              lastLevel = st.level;
              const ticked = st.steps.filter((x) => done.has(x.key)).length + (done.has(st.task.key) ? 1 : 0);
              const pct = Math.min(100, Math.max((st.loggedMinutes / 60 / st.hours) * 100, (ticked / (st.steps.length + 1)) * 100));
              return (
                <div key={st.key}>
                  {head}
                  <details className={`sprint ${st.status}`} open={st.status === "current"}>
                    <summary>
                      <span className="num" style={{ background: LEVEL_COL[st.level] }}>{st.n}</span>
                      <span className="ttl">
                        <b>{st.title}</b>
                        <span>{(st.loggedMinutes / 60).toFixed(1)} / {st.hours} h · {ticked} of {st.steps.length + 1} ticked</span>
                        <span className="bar"><i style={{ width: `${pct}%` }} /></span>
                      </span>
                      <span className="when">{st.status === "done" ? "Done ✓" : fmtMonth(st.forecastEnd)}{st.status === "current" && <><br />Now</>}</span>
                    </summary>
                    <div className="sbody">
                      <p style={{ margin: "10px 0 0" }}>{st.goal}</p>
                      <h4>Study</h4>
                      {st.steps.map((x) => (
                        <div key={x.key} className={`ln${done.has(x.key) ? " done" : ""}`}>
                          <label className="lab"><input type="checkbox" className="ck" checked={done.has(x.key)} onChange={(e) => tick(x.key, e.target.checked)} /><span>{x.label}</span></label>
                          <span className="small muted" style={{ whiteSpace: "nowrap" }}>{x.hours} h</span>
                        </div>
                      ))}
                      <h4>Use it</h4>
                      <div className={`ln${done.has(st.task.key) ? " done" : ""}`}>
                        <label className="lab"><input type="checkbox" className="ck" checked={done.has(st.task.key)} onChange={(e) => tick(st.task.key, e.target.checked)} /><span><b>{st.task.title}</b></span></label>
                      </div>
                      <p className="small muted" style={{ margin: "2px 0 0 30px" }}>{st.task.detail}</p>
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
