"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { send } from "@/lib/sync";
import { BOOKS, DOMAINS, ORDER, STAGES, TOPICS, currentStep, type Topic } from "@/lib/money-learning";
import c from "./learn.module.css";

const byId = Object.fromEntries(TOPICS.map((t) => [t.id, t])) as Record<string, Topic>;
const CW = 196, NW = 164, NH = 54, GAP = 76, TOP = 64;
const pos: Record<string, { x: number; y: number }> = {};
STAGES.forEach((_, i) => TOPICS.filter((t) => t.stage === i).forEach((t, j) => { pos[t.id] = { x: 16 + i * CW, y: TOP + j * GAP }; }));
const H = TOP + Math.max(...STAGES.map((_, i) => TOPICS.filter((t) => t.stage === i).length)) * GAP;
const W = 16 + STAGES.length * CW - 14;

const ancestors = (id: string) => { const s = new Set<string>(); const walk = (i: string) => byId[i].pre.forEach((p) => { if (!s.has(p)) { s.add(p); walk(p); } }); walk(id); return s; };
const descendants = (id: string) => { const s = new Set<string>(); const walk = (i: string) => TOPICS.forEach((t) => { if (t.pre.includes(i) && !s.has(t.id)) { s.add(t.id); walk(t.id); } }); walk(id); return s; };

export default function LearnClient({ learned: initial, today }: { learned: string[]; today: string }) {
  const router = useRouter();
  const [done, setDone] = useState(() => new Set(initial));
  const [sel, setSel] = useState<string | null>(null);
  const [round, setRound] = useState<0 | 1 | 2>(0);
  const nowIdx = currentStep(today);
  const r1 = TOPICS.filter((t) => t.round === 1);
  const r1Done = r1.filter((t) => done.has(t.id)).length;
  const next = (nowIdx >= 0 ? ORDER.slice(nowIdx) : ORDER).flatMap((o) => o.ids).find((id) => !done.has(id)) ?? TOPICS.find((t) => !done.has(t.id))?.id;

  const toggle = async (id: string) => {
    const on = !done.has(id);
    setDone((d) => { const n = new Set(d); if (on) n.add(id); else n.delete(id); return n; });
    if (await send({ method: "PUT", url: "/api/money/learning", body: { id, done: on } })) router.refresh();
  };
  const pick = (id: string | null) => {
    setSel(id);
    if (id && typeof window !== "undefined" && window.innerWidth < 900) document.getElementById("topic")?.scrollIntoView({ behavior: "smooth" });
  };

  const { A, D } = useMemo(() => ({ A: sel ? ancestors(sel) : null, D: sel ? descendants(sel) : null }), [sel]);
  const related = (id: string) => (!sel || id === sel || A!.has(id) || D!.has(id)) && (!round || byId[id].round === round);
  const t = sel ? byId[sel] : null;
  const unlocks = t ? TOPICS.filter((x) => x.pre.includes(t.id)) : [];
  const Chip = ({ id }: { id: string }) => (
    <button className="chip" onClick={() => pick(id)}>{done.has(id) ? "✓ " : ""}{byId[id].title}</button>
  );

  return (
    <main>
      <section className="page-hero">
        <div className="wrap">
          <p className="eyebrow"><Link href="/money">Money</Link> · learning track</p>
          <h1>What to learn about money, in two rounds</h1>
          <p>Round 1 (to June 2027) teaches enough to run your own money and savings. Round 2 goes deep, starting with the home you want in about two years. {r1Done} of {r1.length} round 1 topics learned, {done.size} of {TOPICS.length} overall.{next ? ` Next up: ${byId[next].title}.` : ""}</p>
          <p className="note">Education, not personal advice. Tax figures checked 11 Dec 2026; flagged items change often.</p>
        </div>
      </section>

      <section className="sec">
        <div className="wrap">
          <div className={c.bar}>
            <div className={c.legend}>
              {Object.values(DOMAINS).map((d) => <span key={d.name}><i className={c.dot} style={{ background: d.colour }} />{d.name}</span>)}
              <span><i className={c.dot} style={{ background: "var(--gold)", width: 8, height: 8 }} />learned</span>
            </div>
            <div className={c.seg} role="group" aria-label="Show round">
              {([0, 1, 2] as const).map((r) => <button key={r} aria-pressed={round === r} onClick={() => setRound(r)}>{r === 0 ? "All" : r === 1 ? "Round 1: basics" : "Round 2: deep"}</button>)}
            </div>
          </div>
          <div className={c.grid}>
            <div className={c.graph}>
              <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Knowledge graph: six stages from foundations to the long game; arrows run from prerequisite to topic">
                <defs>
                  <marker id="ml-ar" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill="#a9b89a" /></marker>
                  <marker id="ml-ah" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L8 4L0 8z" fill="#e3a72f" /></marker>
                </defs>
                {STAGES.map((s, i) => (
                  <g key={s.name}><text className={c.col} x={16 + i * CW} y={24}>{s.name}</text><text className={c.when} x={16 + i * CW} y={42}>{s.when}</text></g>
                ))}
                {TOPICS.flatMap((n) => n.pre.map((p) => {
                  const a = pos[p], b = pos[n.id];
                  const x1 = a.x + NW, y1 = a.y + NH / 2, x2 = b.x - 2, y2 = b.y + NH / 2, mx = (x1 + x2) / 2;
                  const hot = !!sel && ((A!.has(p) && (A!.has(n.id) || n.id === sel)) || ((p === sel || D!.has(p)) && D!.has(n.id)));
                  return <path key={p + n.id} className={`${c.edge} ${hot ? c.hot : sel ? c.dim : ""}`} markerEnd={`url(#${hot ? "ml-ah" : "ml-ar"})`} d={`M${x1} ${y1}C${mx} ${y1} ${mx} ${y2} ${x2} ${y2}`} />;
                }))}
                {TOPICS.map((n) => {
                  const { x, y } = pos[n.id];
                  return (
                    <g key={n.id} className={[c.node, n.id === sel ? c.on : "", related(n.id) ? "" : c.dim, done.has(n.id) ? c.done : ""].join(" ")}
                      tabIndex={0} role="button" aria-label={n.title} aria-pressed={n.id === sel}
                      onClick={() => pick(n.id === sel ? null : n.id)}
                      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(n.id); } }}>
                      <rect className={c.box} x={x} y={y} width={NW} height={NH} rx={12} />
                      <rect x={x} y={y + 10} width={5} height={NH - 20} rx={2} fill={DOMAINS[n.domain].colour} />
                      {done.has(n.id) && <circle cx={x + NW - 12} cy={y + 12} r={5} fill="#e3a72f" />}
                      <text x={x + 16} y={y + 23}>{n.short[0]}</text>
                      <text x={x + 16} y={y + 40}>{n.short[1]}</text>
                    </g>
                  );
                })}
              </svg>
            </div>
            <aside className={c.panel} id="topic" aria-live="polite">
              {!t ? (
                <>
                  <h3>Pick a topic</h3>
                  <p className={c.why}>Tap a node to see what to learn, why it matters for you, and what it builds on. Arrows run from what you need first to what it unlocks.</p>
                  {next && <><h4>Next up</h4><div className={c.chips}><Chip id={next} /></div></>}
                </>
              ) : (
                <>
                  <span className={c.tag}><i className={c.dot} style={{ background: DOMAINS[t.domain].colour }} />{DOMAINS[t.domain].name} · Round {t.round} · {STAGES[t.stage].when}</span>
                  <h3>{t.title}</h3>
                  <p className={c.why}>{t.why}</p>
                  <h4>What to learn</h4>
                  <ul>{t.learn.map((l) => <li key={l}>{l}</li>)}</ul>
                  {t.flag && <div className={c.flag}>{t.flag}</div>}
                  <h4>Builds on</h4>
                  <div className={c.chips}>{t.pre.length ? t.pre.map((p) => <Chip key={p} id={p} />) : <span>Nothing, a starting point.</span>}</div>
                  <h4>Unlocks</h4>
                  <div className={c.chips}>{unlocks.length ? unlocks.map((u) => <Chip key={u.id} id={u.id} />) : <span>An end point.</span>}</div>
                  <button className={`${c.btn} ${done.has(t.id) ? c.on : ""}`} onClick={() => toggle(t.id)}>{done.has(t.id) ? "Learned ✓" : "Mark as learned"}</button>
                </>
              )}
            </aside>
          </div>
        </div>
      </section>

      <section className="sec">
        <div className="wrap">
          <h2>Learning order</h2>
          <p className="lede">Timed to the Dutch calendar: box 3 lands in April, as you file your return. Investing starts once the buffer is in place, and only with money you won&apos;t need for the house.</p>
          <div className={c.order}>
            {ORDER.map((o, i) => (
              <div key={o.label} className={`${c.step} ${o.round === 2 ? c.r2 : ""} ${i === nowIdx ? c.now : ""}`}>
                <span className={c.rd}>Round {o.round}{i === nowIdx ? " · now" : ""}</span>
                <b>{o.label}</b>
                <p>{o.text}</p>
                <div className={c.chips}>{o.ids.map((id) => <Chip key={id} id={id} />)}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="sec">
        <div className="wrap">
          <h2>Books</h2>
          <p className="lede">Most are American: skip the 401(k), IRA and US tax chapters; the Dutch versions are in the graph. For the NL parts: Wijzer in geldzaken, Nibud, the Belastingdienst site and the Consumentenbond.</p>
          {([1, 2] as const).map((r) => (
            <div key={r}>
              <h3 style={{ marginTop: 18 }}>{r === 1 ? "Round 1: basics" : "Round 2: deep"}</h3>
              <div className={c.books}>
                {BOOKS.filter((b) => b.round === r).map((b) => <div key={b.title} className={c.book}><b>{b.title}</b> · {b.author}<p>{b.why}</p></div>)}
              </div>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
