"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useSave } from "@/lib/useSave";
import type { HobbyStatus } from "@/db/schema";
import type { HobbyCard, HobbySessionRow } from "@/lib/hobbies";
import { CLUSTERS, IDEAS, type Cluster, type Idea } from "@/lib/hobby-ideas";
import c from "./hobbies.module.css";

type Stats = {
  minutesMonth: number; minutesYear: number; streak: number; tried: number; total: number; hooked: number;
  favourite: { name: string; emoji: string; joy: number } | null;
};
type Props = { today: string; cards: HobbyCard[]; recent: HobbySessionRow[]; stats: Stats };

const JOY = [
  { e: "😕", t: "Meh" }, { e: "😐", t: "Okay" }, { e: "🙂", t: "Nice" }, { e: "😄", t: "Fun" }, { e: "🤩", t: "Loved it" },
];
const MINUTES = [15, 30, 45, 60, 90, 120];
const COLOURS = ["#d9583b", "#e3a72f", "#d17a8c", "#8e7bb5", "#4f8dbf", "#2f7a72", "#6f8f3a", "#a8744f"];
const EMOJIS = ["🎨", "🧶", "📷", "🎹", "🎸", "🪴", "🧁", "🍳", "✍️", "📚", "🧗", "🏊", "💃", "🧘", "🏺", "🪡", "♟️", "🎲", "🔭", "🚲", "🛶", "🎤", "🧩", "🖌️"];

const SHELVES: { key: HobbyStatus | "rest"; title: string; blurb: string }[] = [
  { key: "hooked", title: "Hooked", blurb: "Keepers. These earned a place in your weeks." },
  { key: "trying", title: "Trying", blurb: "Experiments in progress. Give each a few honest tries before you decide." },
  { key: "someday", title: "Someday", blurb: "Seeds in the jar. Spin the wheel when you can't pick." },
  { key: "rest", title: "Resting", blurb: "Paused for now, or not for you. Both are useful answers." },
];

const hm = (min: number) => {
  if (!min) return "0 min";
  const h = Math.floor(min / 60), m = min % 60;
  return h ? (m ? `${h} h ${m}` : `${h} h`) : `${m} min`;
};
const ago = (day: string | null, today: string) => {
  if (!day) return "not yet";
  const d = Math.round((Date.parse(today) - Date.parse(day)) / 86_400_000);
  return d <= 0 ? "today" : d === 1 ? "yesterday" : d < 14 ? `${d} days ago` : d < 60 ? `${Math.round(d / 7)} weeks ago` : `${Math.round(d / 30)} months ago`;
};
const dayLabel = (iso: string) => new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));

/** Growth stage from status and sessions: a seed, a sprout, a bud, a bloom, or a fallen leaf. */
function stageOf(h: HobbyCard): 0 | 1 | 2 | 3 | -1 {
  if (h.status === "dropped") return -1;
  if (h.status === "hooked" || h.sessions >= 6) return 3;
  if (h.sessions >= 3) return 2;
  if (h.sessions >= 1) return 1;
  return 0;
}

export function Bloom({ stage, colour, size = 64 }: { stage: 0 | 1 | 2 | 3 | -1; colour: string; size?: number }) {
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden className={c.bloom} data-stage={stage}>
      <ellipse cx="32" cy="58" rx="20" ry="4" fill="currentColor" opacity=".12" />
      {stage === -1 && (
        <path d="M18 50c6-14 22-18 30-14-4 10-18 18-30 14z" fill="#a8744f" opacity=".75" transform="rotate(-12 32 44)" />
      )}
      {stage === 0 && <ellipse cx="32" cy="52" rx="6" ry="4.5" fill="#a8744f" />}
      {stage >= 1 && <path d="M32 57V30" stroke="#5f7d3a" strokeWidth="3" strokeLinecap="round" className={c.stem} />}
      {stage >= 1 && (
        <g fill="#6f8f3a" className={c.leaves}>
          <path d="M32 46c-8 0-13-5-14-11 7 0 13 4 14 11z" />
          <path d="M32 41c7-1 12-6 12-12-7 1-12 5-12 12z" />
        </g>
      )}
      {stage === 2 && (
        <g className={c.head}>
          <path d="M32 14c6 5 7 12 0 18-7-6-6-13 0-18z" fill={colour} />
          <path d="M32 32c-3-2-5-5-5-8 2 2 4 3 5 3z" fill="#6f8f3a" />
        </g>
      )}
      {stage === 3 && (
        <g className={c.head}>
          {[0, 60, 120, 180, 240, 300].map((r) => (
            <ellipse key={r} cx="32" cy="14" rx="5.5" ry="9" fill={colour} transform={`rotate(${r} 32 23)`} opacity=".95" />
          ))}
          <circle cx="32" cy="23" r="5" fill="#e3a72f" stroke="#fff" strokeWidth="1.5" />
        </g>
      )}
    </svg>
  );
}

function JoyDots({ joys }: { joys: number[] }) {
  if (!joys.length) return null;
  return (
    <span className={c.joys} aria-label={`Last ${joys.length} sessions, fun rated ${joys.join(", ")} out of 5`}>
      {joys.map((j, i) => <i key={i} style={{ height: `${6 + j * 3}px`, opacity: 0.35 + j * 0.13 }} />)}
    </span>
  );
}

type Sheet =
  | { kind: "log"; hobbyId: number | null }
  | { kind: "hobby"; id: number }
  | { kind: "edit"; id: number | null }
  | { kind: "spin" };

export default function HobbyLab({ today, cards, recent, stats }: Props) {
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [burst, setBurst] = useState<string | null>(null);
  const byId = useMemo(() => new Map(cards.map((h) => [h.id, h])), [cards]);
  const loggable = cards.filter((h) => h.status === "trying" || h.status === "hooked");
  const spinPool = cards.filter((h) => h.status === "someday" || h.status === "trying");
  const byName = useMemo(() => new Map(cards.map((h) => [h.name.toLowerCase(), h])), [cards]);
  const [idea, setIdea] = useState<Idea | null>(null);
  const clusterMinutes = useMemo(() => {
    const m = Object.fromEntries(Object.keys(CLUSTERS).map((k) => [k, 0])) as Record<Cluster, number>;
    for (const h of cards) if (h.cluster && h.cluster in m) m[h.cluster as Cluster] += h.minutes;
    return m;
  }, [cards]);

  const celebrate = (emoji: string) => { setBurst(emoji); setTimeout(() => setBurst(null), 1400); };

  const shelf = (key: HobbyStatus | "rest") =>
    cards.filter((h) => (key === "rest" ? h.status === "paused" || h.status === "dropped" : h.status === key));

  return (
    <main className={c.page}>
      <section className={`today-hero ${c.hero}`}>
        <div className="wrap">
          <p className="eyebrow">Hobby lab · {new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${today}T00:00:00Z`))}</p>
          <div className={c.heroGrid}><div>
          <h1>{stats.minutesMonth ? <>{hm(stats.minutesMonth)} <span className={c.of}>of play this month</span></> : "Play, on purpose"}</h1>
          <p className={c.sub}>
            {cards.length
              ? "Try things for the fun of it. Log how it felt, and let the ones that light you up grow."
              : "A place for the hobbies you've been meaning to try. Add the first one, give it a few goes, and see what blooms."}
          </p>
          </div><SparkMap minutes={clusterMinutes} /></div>
          <div className={c.compass}><span>Fun <b>over</b> mastery</span><span>Hands-on <b>+</b> physical</span><span>Solo <b>and</b> social</span></div>
          <div className={c.stats}>
            <div><b>{stats.tried}<small>/{stats.total}</small></b><span>tried</span></div>
            <div><b>{stats.hooked}</b><span>hooked</span></div>
            <div><b>{stats.streak}<small> wk</small></b><span>play streak</span></div>
            <div><b>{hm(stats.minutesYear)}</b><span>this year</span></div>
          </div>
          {stats.favourite && <p className={c.fav}>Most fun so far: <b>{stats.favourite.emoji} {stats.favourite.name}</b> ({stats.favourite.joy}/5)</p>}
          <div className={c.heroBtns}>
            <button type="button" className={c.spinBtn} onClick={() => setSheet({ kind: "spin" })}>
              <span aria-hidden>🎲</span> {spinPool.length ? "What should I do?" : "Surprise me"}
            </button>
            <button type="button" className={c.ghost} onClick={() => setSheet({ kind: "edit", id: null })}>+ Add a hobby</button>
          </div>
        </div>
      </section>

      {loggable.length > 0 && (
        <section className="tsec">
          <div className="wrap">
            <h2>Log a session</h2>
            <div className={c.quick}>
              {loggable.map((h) => (
                <button key={h.id} type="button" className={c.qbtn} style={{ "--c": h.colour } as React.CSSProperties} onClick={() => setSheet({ kind: "log", hobbyId: h.id })}>
                  <span className={c.qemoji} aria-hidden>{h.emoji}</span>
                  <span className={c.qname}>{h.name}</span>
                  <small>{h.sessions ? `${h.sessions}× · ${ago(h.lastDay, today)}` : "first go"}</small>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {SHELVES.map((s) => {
        const list = shelf(s.key);
        if (!list.length) return null;
        return (
          <section key={s.key} className="tsec">
            <div className="wrap">
              <h2>{s.title} <span className={c.count}>{list.length}</span></h2>
              <p className="hint">{s.blurb}</p>
              <div className={c.grid}>
                {list.map((h) => {
                  const due = h.status === "trying" && h.sessions >= h.tries;
                  return (
                    <button key={h.id} type="button" className={`${c.card} ${h.status === "dropped" ? c.faded : ""}`} style={{ "--c": h.colour } as React.CSSProperties} onClick={() => setSheet({ kind: "hobby", id: h.id })}>
                      <div className={c.plot}>
                        <Bloom stage={stageOf(h)} colour={h.colour} />
                        <span className={c.badge} aria-hidden>{h.emoji}</span>
                      </div>
                      <div className={c.body}>
                        <b className={c.name}>{h.name}</b>
                        {h.status === "trying" && (
                          <span className={c.tries} aria-label={`${Math.min(h.sessions, h.tries)} of ${h.tries} tries`}>
                            {Array.from({ length: h.tries }, (_, i) => <i key={i} data-on={i < h.sessions} />)}
                          </span>
                        )}
                        <span className={c.meta}>
                          {h.sessions ? <>{hm(h.minutes)} · {ago(h.lastDay, today)}</> : h.firstStep ? <>First step: {h.firstStep}</> : "Not tried yet"}
                        </span>
                        <JoyDots joys={h.joys} />
                        {due && <span className={c.verdict}>Verdict time</span>}
                        {h.status === "dropped" && h.lesson && <span className={c.meta}>“{h.lesson}”</span>}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        );
      })}

      <IdeaField byName={byName} onIdea={(i) => { const h = byName.get(i.name.toLowerCase()); if (h) setSheet({ kind: "hobby", id: h.id }); else setIdea(i); }} />

      {recent.length > 0 && (
        <section className="tsec">
          <div className="wrap">
            <h2>Recent sessions</h2>
            <ul className={c.recent}>
              {recent.map((r) => {
                const h = byId.get(r.hobbyId);
                return (
                  <li key={r.id} style={{ "--c": h?.colour ?? "#e3a72f" } as React.CSSProperties}>
                    <span className={c.remoji} aria-hidden>{h?.emoji}</span>
                    <span><b>{h?.name}</b><small>{dayLabel(r.day)} · {hm(r.minutes)}{r.note ? ` · ${r.note}` : ""}</small></span>
                    <span className={c.rjoy} title={JOY[r.joy - 1].t}>{JOY[r.joy - 1].e}</span>
                    <DeleteSession id={r.id} />
                  </li>
                );
              })}
            </ul>
          </div>
        </section>
      )}
      <div style={{ height: 24 }} />

      {sheet?.kind === "log" && (
        <LogSheet hobbies={loggable.length ? loggable : cards.filter((h) => h.status !== "dropped")} initial={sheet.hobbyId} today={today}
          onClose={() => setSheet(null)} onLogged={(joy, emoji) => { setSheet(null); if (joy >= 4) celebrate(emoji); }} />
      )}
      {sheet?.kind === "hobby" && byId.get(sheet.id) && (
        <HobbySheet h={byId.get(sheet.id)!} today={today} sessions={recent.filter((r) => r.hobbyId === sheet.id)}
          onClose={() => setSheet(null)} onLog={() => setSheet({ kind: "log", hobbyId: sheet.id })} onEdit={() => setSheet({ kind: "edit", id: sheet.id })}
          onHooked={(e) => celebrate(e)} />
      )}
      {sheet?.kind === "edit" && (
        <EditSheet h={sheet.id ? byId.get(sheet.id) ?? null : null} onClose={() => setSheet(null)} />
      )}
      {sheet?.kind === "spin" && (
        <SpinSheet pool={spinPool} ideas={IDEAS.filter((i) => !byName.has(i.name.toLowerCase()))} onClose={() => setSheet(null)}
          onLog={(id) => setSheet({ kind: "log", hobbyId: id })} onIdea={(i) => { setSheet(null); setIdea(i); }} />
      )}
      {idea && <PlantSheet idea={idea} onClose={() => setIdea(null)} onPlanted={(e) => { setIdea(null); celebrate(e); }} />}
      {burst && <Burst emoji={burst} />}
    </main>
  );
}

function Scrim({ onClose, label, children }: { onClose: () => void; label: string; children: React.ReactNode }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);
  return (
    <div className="scrim" onClick={onClose}>
      <div className={`sheet ${c.sheet}`} role="dialog" aria-modal="true" aria-label={label} onClick={(e) => e.stopPropagation()}>{children}</div>
    </div>
  );
}

function LogSheet({ hobbies, initial, today, onClose, onLogged }: {
  hobbies: HobbyCard[]; initial: number | null; today: string; onClose: () => void; onLogged: (joy: number, emoji: string) => void;
}) {
  const save = useSave();
  const [id, setId] = useState<number | null>(initial ?? hobbies[0]?.id ?? null);
  const [minutes, setMinutes] = useState(45);
  const [joy, setJoy] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [yesterday, setYesterday] = useState(false);
  const h = hobbies.find((x) => x.id === id);
  const submit = async () => {
    if (!id || !joy) return;
    const d = new Date(`${today}T00:00:00Z`); d.setUTCDate(d.getUTCDate() - 1);
    const r = await save.call("POST", "/api/hobbies/sessions", {
      hobbyId: id, minutes, joy, note: note.trim() || null, day: yesterday ? d.toISOString().slice(0, 10) : today, clientId: crypto.randomUUID(),
    });
    if (r) onLogged(joy, h?.emoji ?? "✨");
  };
  return (
    <Scrim onClose={onClose} label="Log a hobby session">
      <h3>{h ? <>{h.emoji} {h.name}</> : "Log a session"}</h3>
      <p>{h?.sessions ? `Session ${h.sessions + 1}${h.status === "trying" && h.sessions < h.tries ? ` of ${h.tries} tries` : ""}.` : "Your first go. Enjoy it, it doesn't have to be good."}</p>
      {!initial && hobbies.length > 1 && (
        <div className="presets">
          {hobbies.map((x) => <button key={x.id} type="button" className="chip" aria-pressed={x.id === id} onClick={() => setId(x.id)}>{x.emoji} {x.name}</button>)}
        </div>
      )}
      <p className={c.lab}>How long</p>
      <div className="presets">
        {MINUTES.map((m) => <button key={m} type="button" className="chip" aria-pressed={m === minutes} onClick={() => setMinutes(m)}>{hm(m)}</button>)}
      </div>
      <p className={c.lab}>How much fun was it?</p>
      <div className={c.joyRow} role="radiogroup" aria-label="How much fun">
        {JOY.map((j, i) => (
          <button key={i} type="button" role="radio" aria-checked={joy === i + 1} className={c.joyBtn} onClick={() => setJoy(i + 1)}>
            <span aria-hidden>{j.e}</span><small>{j.t}</small>
          </button>
        ))}
      </div>
      <input className={c.inp} placeholder="A note for future you (optional)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={400} aria-label="Note" />
      <label className={c.check}><input type="checkbox" checked={yesterday} onChange={(e) => setYesterday(e.target.checked)} /> It was yesterday</label>
      {save.error && <p className={c.err}>{save.error}</p>}
      <div className="actions">
        <button type="button" className="btn" onClick={onClose}>Cancel</button>
        <button type="button" className="btn primary" disabled={!id || !joy || save.busy} onClick={submit}>{save.busy ? "Saving…" : "Log it"}</button>
      </div>
    </Scrim>
  );
}

const MOVES: { to: HobbyStatus; label: string; hint: string }[] = [
  { to: "hooked", label: "🌸 I'm hooked", hint: "Keep it" },
  { to: "trying", label: "🌱 Keep trying", hint: "More tries" },
  { to: "paused", label: "⏸ Pause", hint: "Not now" },
  { to: "dropped", label: "🍂 Not for me", hint: "Let it go" },
  { to: "someday", label: "🫙 Back to someday", hint: "Later" },
];

function HobbySheet({ h, today, sessions, onClose, onLog, onEdit, onHooked }: {
  h: HobbyCard; today: string; sessions: HobbySessionRow[]; onClose: () => void; onLog: () => void; onEdit: () => void; onHooked: (emoji: string) => void;
}) {
  const save = useSave();
  const [lesson, setLesson] = useState(h.lesson ?? "");
  const [dropping, setDropping] = useState(false);
  const [removing, setRemoving] = useState(false);
  const due = h.status === "trying" && h.sessions >= h.tries;
  const move = async (to: HobbyStatus) => {
    if (to === "dropped" && !dropping) { setDropping(true); return; }
    const r = await save.call("PATCH", `/api/hobbies/${h.id}`, { status: to, ...(to === "dropped" ? { lesson } : {}) });
    if (r) { if (to === "hooked") onHooked(h.emoji); onClose(); }
  };
  /** Tap once to arm, again to delete the hobby (and its sessions, if any). */
  const remove = async () => {
    if (!removing) { setRemoving(true); return; }
    if (await save.call("DELETE", `/api/hobbies/${h.id}`)) onClose();
  };
  return (
    <Scrim onClose={onClose} label={h.name}>
      <div className={c.shead} style={{ "--c": h.colour } as React.CSSProperties}>
        <Bloom stage={stageOf(h)} colour={h.colour} size={80} />
        <div>
          <h3>{h.emoji} {h.name}</h3>
          <p>{h.sessions ? `${h.sessions} session${h.sessions === 1 ? "" : "s"} · ${hm(h.minutes)} · last ${ago(h.lastDay, today)}${h.joyAvg ? ` · fun ${h.joyAvg}/5` : ""}` : "Not tried yet"}</p>
        </div>
      </div>
      {h.why && <p className={c.para}><b>Why:</b> {h.why}</p>}
      {h.firstStep && <p className={c.para}><b>First step:</b> {h.firstStep}</p>}
      {h.needs && <p className={c.para}><b>Needs:</b> {h.needs}</p>}
      {h.lesson && h.status === "dropped" && <p className={c.para}><b>What I learned:</b> {h.lesson}</p>}
      {due && <p className={c.due}>You&apos;ve given it {h.sessions} tries. Time for an honest verdict.</p>}

      {h.status !== "dropped" && <button type="button" className={`btn primary ${c.wide}`} onClick={onLog}>Log a session</button>}

      <p className={c.lab}>Move it</p>
      <div className={c.moves}>
        {MOVES.filter((m) => m.to !== h.status).map((m) => (
          <button key={m.to} type="button" className="chip" onClick={() => move(m.to)} disabled={save.busy}>{m.label}</button>
        ))}
      </div>
      {dropping && (
        <div className={c.dropBox}>
          <input className={c.inp} autoFocus placeholder="What did you learn? e.g. too fiddly, loved the colours though" value={lesson} onChange={(e) => setLesson(e.target.value)} maxLength={400} aria-label="What you learned" />
          <button type="button" className="btn" onClick={() => move("dropped")} disabled={save.busy}>Let it go</button>
        </div>
      )}

      {sessions.length > 0 && (
        <>
          <p className={c.lab}>Recent</p>
          <ul className={c.mini}>
            {sessions.slice(0, 5).map((r) => <li key={r.id}><span>{dayLabel(r.day)}</span><span>{hm(r.minutes)}</span><span>{JOY[r.joy - 1].e}</span>{r.note && <small>{r.note}</small>}</li>)}
          </ul>
        </>
      )}
      {save.error && <p className={c.err}>{save.error}</p>}
      <div className="actions">
        <button type="button" className="btn danger" onClick={remove} onBlur={() => setRemoving(false)} disabled={save.busy}>
          {removing ? (h.sessions ? `Remove with ${h.sessions} session${h.sessions === 1 ? "" : "s"}?` : "Remove for good?") : "Remove"}
        </button>
        <button type="button" className="btn" onClick={onEdit}>Edit</button>
        <button type="button" className="btn" onClick={onClose}>Close</button>
      </div>
    </Scrim>
  );
}

function EditSheet({ h, onClose }: { h: HobbyCard | null; onClose: () => void }) {
  const save = useSave();
  const [f, setF] = useState({
    name: h?.name ?? "", emoji: h?.emoji ?? EMOJIS[0], colour: h?.colour ?? COLOURS[0],
    why: h?.why ?? "", firstStep: h?.firstStep ?? "", needs: h?.needs ?? "", tries: h?.tries ?? 3,
    status: (h?.status ?? "someday") as HobbyStatus, cluster: (h?.cluster ?? null) as Cluster | null,
  });
  const [sure, setSure] = useState(false);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));
  const submit = async () => {
    const r = await save.call(h ? "PATCH" : "POST", h ? `/api/hobbies/${h.id}` : "/api/hobbies", f);
    if (r) onClose();
  };
  const del = async () => {
    if (!h) return;
    if (!sure) { setSure(true); return; }
    if (await save.call("DELETE", `/api/hobbies/${h.id}`)) onClose();
  };
  return (
    <Scrim onClose={onClose} label={h ? "Edit hobby" : "Add a hobby"}>
      <h3>{h ? "Edit hobby" : "Add a hobby"}</h3>
      <p>{h ? "Change anything. Sessions stay." : "Something you've wanted to try. It starts on the Someday shelf."}</p>
      <div className={c.form}>
        <label>Name<input className={c.inp} value={f.name} onChange={(e) => set("name", e.target.value)} maxLength={60} placeholder="e.g. Pottery" autoFocus={!h} /></label>
        <div>
          <span className={c.flab}>Icon</span>
          <div className={c.emojis}>
            {EMOJIS.map((e) => <button key={e} type="button" aria-pressed={f.emoji === e} onClick={() => set("emoji", e)} aria-label={e}>{e}</button>)}
            <input className={c.emojiIn} value={EMOJIS.includes(f.emoji) ? "" : f.emoji} onChange={(e) => e.target.value && set("emoji", e.target.value)} placeholder="other" maxLength={8} aria-label="Other emoji" />
          </div>
        </div>
        <div>
          <span className={c.flab}>Kind</span>
          <div className="presets" style={{ margin: "4px 0 0" }}>
            {(Object.keys(CLUSTERS) as Cluster[]).map((k) => (
              <button key={k} type="button" className="chip" aria-pressed={f.cluster === k}
                onClick={() => setF((x) => ({ ...x, cluster: x.cluster === k ? null : k, colour: x.cluster === k ? x.colour : CLUSTERS[k].colour }))}>
                {CLUSTERS[k].emoji} {CLUSTERS[k].label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className={c.flab}>Flower colour</span>
          <div className={c.swatches}>
            {COLOURS.map((col) => <button key={col} type="button" aria-pressed={f.colour === col} style={{ background: col }} onClick={() => set("colour", col)} aria-label={col} />)}
          </div>
        </div>
        <label>Why it appeals<input className={c.inp} value={f.why} onChange={(e) => set("why", e.target.value)} maxLength={400} placeholder="Optional" /></label>
        <label>Smallest first step<input className={c.inp} value={f.firstStep} onChange={(e) => set("firstStep", e.target.value)} maxLength={400} placeholder="e.g. book one trial class" /></label>
        <label>What it needs (gear, cost, place)<input className={c.inp} value={f.needs} onChange={(e) => set("needs", e.target.value)} maxLength={400} placeholder="Optional" /></label>
        <label>Tries before a verdict
          <div className="presets" style={{ margin: "4px 0 0" }}>
            {[1, 2, 3, 4, 5, 6, 8].map((n) => <button key={n} type="button" className="chip" aria-pressed={f.tries === n} onClick={() => set("tries", n)}>{n}</button>)}
          </div>
        </label>
        {!h && (
          <div>
            <span className={c.flab}>Start on</span>
            <div className="presets" style={{ margin: "4px 0 0" }}>
              <button type="button" className="chip" aria-pressed={f.status === "someday"} onClick={() => set("status", "someday")}>🫙 Someday</button>
              <button type="button" className="chip" aria-pressed={f.status === "trying"} onClick={() => set("status", "trying")}>🌱 Trying now</button>
            </div>
          </div>
        )}
      </div>
      {save.error && <p className={c.err}>{save.error}</p>}
      <div className="actions">
        {h && <button type="button" className="btn danger" onClick={del} disabled={save.busy}>{sure ? "Delete with its sessions?" : "Delete"}</button>}
        <button type="button" className="btn" onClick={onClose}>Cancel</button>
        <button type="button" className="btn primary" onClick={submit} disabled={!f.name.trim() || save.busy}>{save.busy ? "Saving…" : h ? "Save" : "Add"}</button>
      </div>
    </Scrim>
  );
}

type SpinItem = { key: string; name: string; emoji: string; colour: string; hobby?: HobbyCard; idea?: Idea };

/**
 * A slot-machine roll that slows down and lands on one. With hobbies on the Someday or Trying shelves it
 * picks among those; otherwise (or on "from the field") it picks an idea not planted yet.
 */
function SpinSheet({ pool, ideas, onClose, onLog, onIdea }: {
  pool: HobbyCard[]; ideas: Idea[]; onClose: () => void; onLog: (id: number) => void; onIdea: (i: Idea) => void;
}) {
  const save = useSave();
  const [field, setField] = useState(!pool.length);
  const items: SpinItem[] = field
    ? ideas.map((i) => ({ key: i.name, name: i.name, emoji: i.emoji, colour: CLUSTERS[i.cluster].colour, idea: i }))
    : pool.map((h) => ({ key: String(h.id), name: h.name, emoji: h.emoji, colour: h.colour, hobby: h }));
  const [idx, setIdx] = useState(() => Math.floor(Math.random() * Math.max(1, items.length)));
  const [rolling, setRolling] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const n = items.length;

  const roll = () => {
    if (timer.current) clearTimeout(timer.current);
    if (!n) { setRolling(false); return; }
    setRolling(true);
    const target = n > 1 ? 16 + Math.floor(Math.random() * Math.min(n, 12)) : 1;
    let k = 0;
    const step = () => {
      k++;
      // jump around the whole list (not just +1) so a big list still feels random
      setIdx((i) => (n > 12 ? Math.floor(Math.random() * n) : (i + 1) % n));
      if (k >= target) { setRolling(false); return; }
      timer.current = setTimeout(step, 45 + (k / target) ** 3 * 280);
    };
    step();
  };
  useEffect(() => { roll(); return () => { if (timer.current) clearTimeout(timer.current); }; }, [field]); // eslint-disable-line react-hooks/exhaustive-deps

  const it = items[Math.min(idx, n - 1)];
  const start = async (h: HobbyCard) => {
    if (await save.call("PATCH", `/api/hobbies/${h.id}`, { status: "trying" })) onClose();
  };
  return (
    <Scrim onClose={onClose} label="Pick something for me">
      {pool.length > 0 && (
        <div className={c.seg} role="radiogroup" aria-label="Spin from">
          <button type="button" role="radio" aria-checked={!field} onClick={() => setField(false)}>My shelves ({pool.length})</button>
          <button type="button" role="radio" aria-checked={field} onClick={() => setField(true)}>The whole field ({ideas.length})</button>
        </div>
      )}
      {it ? (
        <div className={c.slot} style={{ "--c": it.colour } as React.CSSProperties} data-rolling={rolling}>
          <span className={c.slotEmoji} key={it.key + idx}>{it.emoji}</span>
          <b className={c.slotName}>{it.name}</b>
          {it.idea && <small className={c.slotSub}>{CLUSTERS[it.idea.cluster].label} · {it.idea.group}</small>}
        </div>
      ) : <p>Everything in the field is planted. Impressive.</p>}
      {!rolling && it && (
        <div className={c.slotOut}>
          {it.hobby && <p>{it.hobby.firstStep ? <>First step: <b>{it.hobby.firstStep}</b></> : it.hobby.status === "trying" ? `You've done it ${it.hobby.sessions}× so far.` : "What's the smallest way to try it this week?"}</p>}
          {save.error && <p className={c.err}>{save.error}</p>}
          <div className="actions">
            <button type="button" className="btn" onClick={roll}>Spin again</button>
            {it.idea && <button type="button" className="btn primary" onClick={() => onIdea(it.idea!)}>Plant it</button>}
            {it.hobby && (it.hobby.status === "someday"
              ? <button type="button" className="btn primary" onClick={() => start(it.hobby!)} disabled={save.busy}>Let&apos;s try it</button>
              : <button type="button" className="btn primary" onClick={() => onLog(it.hobby!.id)}>Log a session</button>)}
          </div>
        </div>
      )}
    </Scrim>
  );
}

const MARK: Record<HobbyStatus, string> = { someday: "✨", trying: "🌱", hooked: "🌸", paused: "⏸", dropped: "🍂" };

/** The 187-idea sampler: filter by cluster, search, tap to plant. Planted ideas show their shelf. */
function IdeaField({ byName, onIdea }: { byName: Map<string, HobbyCard>; onIdea: (i: Idea) => void }) {
  const [cl, setCl] = useState<Cluster | "all" | "planted">("all");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const counts = useMemo(() => {
    const m: Record<string, number> = { all: IDEAS.length, planted: 0 };
    for (const i of IDEAS) { m[i.cluster] = (m[i.cluster] ?? 0) + 1; if (byName.has(i.name.toLowerCase())) m.planted++; }
    return m;
  }, [byName]);
  const query = q.trim().toLowerCase();
  const shown = IDEAS.filter((i) =>
    (cl === "all" || (cl === "planted" ? byName.has(i.name.toLowerCase()) : i.cluster === cl)) &&
    (!query || i.name.toLowerCase().includes(query) || i.group.toLowerCase().includes(query)));
  const limit = open || query || cl !== "all" ? shown.length : 24;
  return (
    <section className={`tsec ${c.field}`}>
      <div className="wrap">
        <h2>Find your spark <span className={c.count}>{IDEAS.length}</span></h2>
        <p className="hint">A sampler, not a syllabus. Tap anything that makes you curious to plant it on a shelf. The goal is noticing what you want to go back to a second time.</p>
        <input className={c.search} type="search" placeholder="Search ideas (clay, dance, sky…)" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search ideas" />
        <div className={c.ctabs} role="tablist" aria-label="Clusters">
          <button type="button" role="tab" aria-selected={cl === "all"} onClick={() => setCl("all")}>All <small>{counts.all}</small></button>
          {(Object.keys(CLUSTERS) as Cluster[]).map((k) => (
            <button key={k} type="button" role="tab" aria-selected={cl === k} onClick={() => setCl(k)} style={{ "--c": CLUSTERS[k].colour } as React.CSSProperties}>
              <i aria-hidden /> {CLUSTERS[k].label} <small>{counts[k]}</small>
            </button>
          ))}
          {counts.planted > 0 && <button type="button" role="tab" aria-selected={cl === "planted"} onClick={() => setCl("planted")}>🌱 Planted <small>{counts.planted}</small></button>}
        </div>
        <div className={c.ideas}>
          {shown.slice(0, limit).map((i) => {
            const h = byName.get(i.name.toLowerCase());
            return (
              <button key={i.name} type="button" className={c.idea} data-status={h?.status ?? ""} style={{ "--c": CLUSTERS[i.cluster].colour } as React.CSSProperties} onClick={() => onIdea(i)}>
                <span className={c.iemoji} aria-hidden>{h?.emoji ?? i.emoji}</span>
                <span className={c.iname}>{i.name}<small>{i.group}</small></span>
                <span className={c.imark} aria-label={h ? h.status : "not planted"}>{h ? MARK[h.status] : "+"}</span>
              </button>
            );
          })}
        </div>
        {!shown.length && <p className="hint">Nothing matches that. Try another word, or add it as your own hobby.</p>}
        {shown.length > limit && <button type="button" className={`btn ${c.more}`} onClick={() => setOpen(true)}>Show all {shown.length}</button>}
      </div>
    </section>
  );
}

/** Plant an idea from the field: on the Someday shelf (curious) or straight into Trying. */
function PlantSheet({ idea, onClose, onPlanted }: { idea: Idea; onClose: () => void; onPlanted: (emoji: string) => void }) {
  const save = useSave();
  const [firstStep, setFirstStep] = useState("");
  const col = CLUSTERS[idea.cluster];
  const plant = async (status: HobbyStatus) => {
    const r = await save.call("POST", "/api/hobbies", {
      name: idea.name, emoji: idea.emoji, colour: col.colour, cluster: idea.cluster, status, firstStep: firstStep.trim() || null,
    });
    if (r) onPlanted(idea.emoji);
  };
  return (
    <Scrim onClose={onClose} label={`Plant ${idea.name}`}>
      <div className={c.shead} style={{ "--c": col.colour } as React.CSSProperties}>
        <Bloom stage={0} colour={col.colour} size={72} />
        <div>
          <h3>{idea.emoji} {idea.name}</h3>
          <p>{col.label} · {idea.group}</p>
        </div>
      </div>
      <label className={c.flab} htmlFor="fs">Smallest first step (optional)</label>
      <input id="fs" className={c.inp} value={firstStep} onChange={(e) => setFirstStep(e.target.value)} maxLength={400} placeholder="e.g. book one trial class in Utrecht" />
      {save.error && <p className={c.err}>{save.error}</p>}
      <div className={c.plantBtns}>
        <button type="button" className="btn" onClick={() => plant("someday")} disabled={save.busy}>✨ Curious: put it on Someday</button>
        <button type="button" className="btn primary" onClick={() => plant("trying")} disabled={save.busy}>🌱 I&apos;m trying it</button>
      </div>
    </Scrim>
  );
}

/** Six petals, one per cluster; each grows with the hours spent there. A picture of where your play goes. */
function SparkMap({ minutes }: { minutes: Record<Cluster, number> }) {
  const keys = Object.keys(CLUSTERS) as Cluster[];
  const top = Math.max(60, ...keys.map((k) => minutes[k]));
  return (
    <figure className={c.spark} aria-label={`Play by cluster: ${keys.map((k) => `${CLUSTERS[k].label} ${hm(minutes[k])}`).join(", ")}`}>
      <svg viewBox="-60 -60 120 120" aria-hidden>
        {keys.map((k, i) => {
          const len = 14 + 38 * Math.sqrt(minutes[k] / top);
          return (
            <g key={k} transform={`rotate(${i * 60})`}>
              <ellipse cx="0" cy={-len / 2 - 6} rx={Math.max(5, len / 4)} ry={len / 2} fill={CLUSTERS[k].colour} opacity={minutes[k] ? 0.95 : 0.3} className={c.petal} style={{ animationDelay: `${i * 70}ms` }} />
            </g>
          );
        })}
        <circle r="8" fill="var(--gold)" stroke="var(--moss)" strokeWidth="2" />
      </svg>
      <figcaption>{keys.map((k) => <span key={k}><i style={{ background: CLUSTERS[k].colour }} />{CLUSTERS[k].label}</span>)}</figcaption>
    </figure>
  );
}

function DeleteSession({ id }: { id: number }) {
  const save = useSave();
  const [sure, setSure] = useState(false);
  return (
    <button type="button" className={c.rdel} disabled={save.busy}
      onClick={() => (sure ? save.call("DELETE", `/api/hobbies/sessions/${id}`) : setSure(true))}
      onBlur={() => setSure(false)} aria-label={sure ? "Tap again to delete" : "Delete session"}>
      {sure ? "Delete?" : "×"}
    </button>
  );
}

function Burst({ emoji }: { emoji: string }) {
  const bits = useMemo(() => Array.from({ length: 14 }, (_, i) => ({
    x: Math.cos((i / 14) * Math.PI * 2) * (90 + Math.random() * 60),
    y: Math.sin((i / 14) * Math.PI * 2) * (90 + Math.random() * 60) - 40,
    e: i % 3 === 0 ? "🌸" : i % 3 === 1 ? emoji : "✨",
  })), [emoji]);
  return (
    <div className={c.burst} aria-hidden>
      {bits.map((b, i) => <span key={i} style={{ "--x": `${b.x}px`, "--y": `${b.y}px` } as React.CSSProperties}>{b.e}</span>)}
    </div>
  );
}
