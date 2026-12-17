"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import MoveDemo from "@/components/MoveDemo";
import { demoForKey, demoForStep } from "@/lib/move-demos";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSave } from "@/lib/useSave";

/* ---------------- sound, vibration, voice, screen ---------------- */

let ctx: AudioContext | null = null;
function unlockAudio() {
  if (typeof window === "undefined") return;
  ctx ??= new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
  if (ctx.state === "suspended") void ctx.resume();
}
function beep(times = 1, freq = 880, ms = 180) {
  if (!ctx) return;
  for (let i = 0; i < times; i++) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = freq; o.connect(g); g.connect(ctx.destination);
    const t0 = ctx.currentTime + i * (ms / 1000 + 0.12);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.4, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + ms / 1000);
    o.start(t0); o.stop(t0 + ms / 1000 + 0.02);
  }
}
const buzz = (p: number | number[]) => { try { navigator.vibrate?.(p); } catch { /* not supported */ } };
function say(text: string, on: boolean) {
  if (!on || typeof speechSynthesis === "undefined") return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text); u.lang = "en-GB"; u.rate = 1;
  speechSynthesis.speak(u);
}
function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null, gone = false;
    const get = () => navigator.wakeLock.request("screen").then((l) => { if (gone) void l.release(); else lock = l; }).catch(() => {});
    void get();
    const vis = () => { if (document.visibilityState === "visible") void get(); };
    document.addEventListener("visibilitychange", vis);
    return () => { gone = true; document.removeEventListener("visibilitychange", vis); void lock?.release(); };
  }, [active]);
}
const clock = (s: number) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, "0")}`;

/* ---------------- a countdown that survives a backgrounded tab (timestamps, not ticks) ---------------- */

export type Phase = { label: string; detail?: string; seconds: number; kind?: "jog" | "walk" | "stretch" };

function useGuided(phases: Phase[], onPhase: (p: Phase, i: number) => void) {
  const [i, setI] = useState(0);
  const [endAt, setEndAt] = useState<number | null>(null);
  const [left, setLeft] = useState(phases[0]?.seconds ?? 0);
  const [started, setStarted] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [over, setOver] = useState(false);
  const cb = useRef(onPhase); cb.current = onPhase;

  useEffect(() => {
    if (endAt == null) return;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (t < endAt) { setLeft((endAt - t) / 1000); return; }
      // Catch up over any phases that ended while the screen was off.
      let j = i, end = endAt;
      while (t >= end && j < phases.length - 1) { j++; end += phases[j].seconds * 1000; }
      if (t >= end) { setOver(true); setEndAt(null); setLeft(0); beep(3, 660, 260); buzz([300, 120, 300, 120, 600]); cb.current({ label: "Done", seconds: 0 }, phases.length); return; }
      setI(j); setEndAt(end); setLeft((end - t) / 1000); cb.current(phases[j], j);
    }, 250);
    return () => clearInterval(id);
  }, [endAt, i, phases]);

  const start = () => { unlockAudio(); const t = Date.now(); setStarted((s) => s ?? t); setNow(t); setEndAt(t + left * 1000); if (!started) cb.current(phases[i], i); };
  const pause = () => setEndAt(null);
  const skip = () => {
    if (i >= phases.length - 1) { setOver(true); setEndAt(null); return; }
    const j = i + 1; setI(j); setLeft(phases[j].seconds);
    if (endAt != null) { setEndAt(Date.now() + phases[j].seconds * 1000); cb.current(phases[j], j); }
  };
  const elapsed = started ? Math.round(((endAt != null ? now : Date.now()) - started) / 1000) : 0;
  return { i, left, running: endAt != null, started: started != null, over, start, pause, skip, elapsed, finish: () => { setOver(true); setEndAt(null); } };
}

/* ---------------- shared finish form ---------------- */

function Scale({ label, max, value, set, low, high }: { label: string; max: number; value: number | null; set: (n: number) => void; low: string; high: string }) {
  return (
    <fieldset className="tr-scale">
      <legend>{label}</legend>
      <div>{Array.from({ length: max + (label.startsWith("Pain") ? 1 : 0) }, (_, k) => k + (label.startsWith("Pain") ? 0 : 1)).map((n) => (
        <button type="button" key={n} aria-pressed={value === n} onClick={() => set(n)}>{n}</button>
      ))}</div>
      <small><span>{low}</span><span>{high}</span></small>
    </fieldset>
  );
}

function Finish({ kind, onSave, minutes, extra }: { kind: "gym" | "run"; minutes: number; extra?: React.ReactNode; onSave: (f: { effort: number | null; pain: number | null; painWhere: string; notes: string }) => Promise<boolean> }) {
  const [effort, setEffort] = useState<number | null>(null);
  const [pain, setPain] = useState<number | null>(null);
  const [painWhere, setPainWhere] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  if (saved) return (
    <div className="card tr-saved">
      <b>Saved. Well done.</b>
      <p>It counts on Today and Progress. Claude reads your sets, effort and pain from here, so tell it in the coaching thread how it felt and the next session gets adjusted.</p>
      <Link className="btn primary" href="/health/train">Back to the week</Link>
    </div>
  );
  return (
    <div className="card tr-finish">
      <h3>How did it go?</h3>
      <p className="hint" style={{ margin: 0 }}>{minutes} min{kind === "run" ? " including warm-up and cool-down" : ""}.</p>
      {extra}
      <Scale label="Effort" max={10} value={effort} set={setEffort} low="easy" high="all-out" />
      <Scale label="Pain or discomfort" max={10} value={pain} set={setPain} low="none" high="had to stop" />
      {pain != null && pain > 0 && <input className="inp" placeholder="Where? e.g. right buttock, lower back, knee" value={painWhere} onChange={(e) => setPainWhere(e.target.value)} />}
      <textarea className="inp" rows={3} placeholder="Anything else? What felt good, what was hard, a weight that felt too light…" value={notes} onChange={(e) => setNotes(e.target.value)} />
      <button className="btn primary" disabled={busy} onClick={async () => { setBusy(true); const ok = await onSave({ effort, pain, painWhere: painWhere.trim(), notes: notes.trim() }); setBusy(false); if (ok) setSaved(true); }}>
        {busy ? "Saving…" : "Save session"}
      </button>
    </div>
  );
}

async function postLog(body: unknown): Promise<string | null> {
  try {
    const r = await fetch("/api/logs", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    if (r.ok) return null;
    const d = await r.json().catch(() => ({}));
    return (d as { error?: string }).error ?? `Couldn't save (${r.status})`;
  } catch { return "You're offline. Keep this page open and try again when you're back online."; }
}

/* ---------------- strength ---------------- */

type Ex = { key: string; name: string; sets: number; reps: string; rest: number; load: boolean; cues: string[]; swap?: string; howTo: string; watch: string[] };
type Step = { name: string; detail: string; seconds?: number; perSide?: boolean };
type SetRow = { kg: string; reps: string; done: boolean };

export function StrengthSession({ session, week, today, exercises, warmup, cooldown, last, brace, pain, doneToday }: {
  session: "A" | "B"; week: number; today: string; exercises: Ex[]; warmup: Step[]; cooldown: Step[];
  last: Record<string, { day: string; sets: { kg?: number | null; reps?: number | null }[] }>; brace: string; pain: string; doneToday: boolean;
}) {
  const store = `lifeos-train-${today}-${session}`;
  const router = useRouter();
  const init = useCallback((): { rows: Record<string, SetRow[]>; warm: boolean[]; cool: boolean[]; startedAt: number | null } => {
    const fresh = {
      rows: Object.fromEntries(exercises.map((e) => [e.key, Array.from({ length: e.sets }, (_, k) => {
        const l = last[e.key]?.sets[k] ?? last[e.key]?.sets.at(-1);
        return { kg: l?.kg != null ? String(l.kg) : "", reps: l?.reps != null ? String(l.reps) : (e.reps.match(/\d+/)?.[0] ?? ""), done: false };
      })])),
      warm: warmup.map(() => false), cool: cooldown.map(() => false), startedAt: null as number | null,
    };
    return fresh;
  }, [exercises, last, warmup, cooldown]);
  const [st, setSt] = useState(init);
  const [rest, setRest] = useState<{ endAt: number; label: string } | null>(null);
  const [tick, setTick] = useState(0);
  const loaded = useRef(false);
  const [errLine, alertLine] = useState<string | null>(null);

  useEffect(() => {
    try { const raw = localStorage.getItem(store); if (raw) setSt({ ...init(), ...JSON.parse(raw) }); } catch { /* ignore */ }
    loaded.current = true;
  }, [store, init]);
  useEffect(() => { if (loaded.current) try { localStorage.setItem(store, JSON.stringify(st)); } catch { /* full */ } }, [st, store]);
  useEffect(() => {
    if (!rest) return;
    const id = setInterval(() => {
      setTick(Date.now());
      if (Date.now() >= rest.endAt) { beep(2); buzz([200, 100, 200]); setRest(null); }
    }, 250);
    return () => clearInterval(id);
  }, [rest]);
  useWakeLock(true);

  const startTimer = (seconds: number, label: string) => { unlockAudio(); setRest({ endAt: Date.now() + seconds * 1000, label }); };
  const mark = (key: string, k: number) => {
    setSt((s) => {
      const rows = s.rows[key].map((r, j) => (j === k ? { ...r, done: !r.done } : r));
      return { ...s, startedAt: s.startedAt ?? Date.now(), rows: { ...s.rows, [key]: rows } };
    });
    const ex = exercises.find((e) => e.key === key)!;
    if (!st.rows[key][k].done) startTimer(ex.rest, `Rest before the next set of ${ex.name.split(" (")[0].toLowerCase()}`);
  };
  const edit = (key: string, k: number, f: "kg" | "reps", v: string) =>
    setSt((s) => ({ ...s, rows: { ...s.rows, [key]: s.rows[key].map((r, j) => (j === k ? { ...r, [f]: v.replace(/[^\d.,]/g, "").replace(",", ".") } : r)) } }));

  const doneSets = Object.values(st.rows).flat().filter((r) => r.done).length;
  const allSets = Object.values(st.rows).flat().length;
  const minutes = st.startedAt ? Math.max(1, Math.round((Date.now() - st.startedAt) / 60000)) : 0;
  const left = rest ? Math.max(0, (rest.endAt - (tick || Date.now())) / 1000) : 0;

  const save = async (f: { effort: number | null; pain: number | null; painWhere: string; notes: string }) => {
    const sets = Object.fromEntries(Object.entries(st.rows).map(([k, rows]) => [k, rows.filter((r) => r.done).map((r) => ({ kg: r.kg ? Number(r.kg) : null, reps: r.reps ? Number(r.reps) : null }))]).filter(([, v]) => (v as unknown[]).length));
    const err = await postLog({ goalKey: "gym", value: 1, day: today, clientId: `train-${today}-${session}-${st.startedAt ?? 0}`,
      meta: { session, week, sets, minutes, effort: f.effort, pain: f.pain, painWhere: f.painWhere || undefined, notes: f.notes || undefined } });
    if (err) { alertLine(err); return false; }
    try { localStorage.removeItem(store); } catch { /* ignore */ }
    router.refresh();
    return true;
  };
  return (
    <>
      {doneToday && <p className="tr-note">You already logged a strength session today. Saving again adds a second one.</p>}
      <p className="tr-brace"><b>Your one rule.</b> {brace}</p>
      <p className="hint">{doneSets} of {allSets} sets done{minutes ? ` · ${minutes} min` : ""}. Weights are pre-filled from last time. If every set felt easy (3+ reps left), go up one small step next time.</p>

      <h3 className="tr-h">Warm-up · 8 min</h3>
      <StepList steps={warmup} done={st.warm} toggle={(k) => setSt((s) => ({ ...s, warm: s.warm.map((d, j) => (j === k ? !d : d)) }))} timer={startTimer} />

      <h3 className="tr-h">Workout</h3>
      <div className="tr-exs">
        {exercises.map((e, n) => {
          const rows = st.rows[e.key] ?? [];
          const done = rows.every((r) => r.done);
          const l = last[e.key];
          return (
            <article key={e.key} className={`card tr-ex ${done ? "done" : ""}`}>
              <header>
                <span className="tr-n">{n + 1}</span>
                <MoveDemo id={demoForKey(e.key)} name={e.name} size="thumb" />
                <div><b>{e.name}</b><small>{e.sets} × {e.reps} · rest {e.rest} s{l ? ` · last time ${l.sets.map((x) => `${x.kg ?? "–"}×${x.reps ?? "–"}`).join(", ")}` : ""}</small></div>
              </header>
              <details className="tr-cues">
                <summary>How to · watch out</summary>
                <MoveDemo id={demoForKey(e.key)} name={e.name} />
                <ul>{e.cues.map((c) => <li key={c}>{c}</li>)}</ul>
                {e.watch.length > 0 && <div className="tr-watch"><b>Watch out for</b><ul>{e.watch.map((c) => <li key={c}>{c}</li>)}</ul></div>}
                {e.swap && <p>Hurts or machine taken? Do <b>{e.swap}</b> instead.</p>}
                <a href={e.howTo} target="_blank" rel="noreferrer">Watch the movement →</a>
              </details>
              <div className="tr-sets">
                {rows.map((r, k) => (
                  <div key={k} className={`tr-set ${r.done ? "on" : ""}`}>
                    <span>Set {k + 1}</span>
                    {e.load && <label><input inputMode="decimal" value={r.kg} onChange={(ev) => edit(e.key, k, "kg", ev.target.value)} placeholder="–" aria-label={`Set ${k + 1} kg`} />kg</label>}
                    <label><input inputMode="numeric" value={r.reps} onChange={(ev) => edit(e.key, k, "reps", ev.target.value)} aria-label={`Set ${k + 1} reps`} />{/\d\s*s\b/.test(e.reps) ? "s" : "reps"}</label>
                    <button type="button" className="tr-tick" aria-pressed={r.done} aria-label={`Set ${k + 1} done`} onClick={() => mark(e.key, k)}>✓</button>
                  </div>
                ))}
              </div>
            </article>
          );
        })}
      </div>

      <h3 className="tr-h">Cool-down · 3 min</h3>
      <StepList steps={cooldown} done={st.cool} toggle={(k) => setSt((s) => ({ ...s, cool: s.cool.map((d, j) => (j === k ? !d : d)) }))} timer={startTimer} />

      <p className="tr-pain">{pain}</p>
      <Finish kind="gym" minutes={minutes || 55} onSave={save} />
      {errLine && <p className="err">{errLine}</p>}

      {rest && (
        <div className="tr-restbar" role="timer" aria-live="polite">
          <div><small>{rest.label}</small><b>{clock(left)}</b></div>
          <button className="btn sm" onClick={() => setRest((r) => r && { ...r, endAt: r.endAt + 30000 })}>+30 s</button>
          <button className="btn sm" onClick={() => setRest(null)}>Skip</button>
        </div>
      )}
    </>
  );
}

function StepList({ steps, done, toggle, timer }: { steps: Step[]; done: boolean[]; toggle: (k: number) => void; timer: (s: number, label: string) => void }) {
  return (
    <ul className="tr-steps">
      {steps.map((s, k) => (
        <li key={k} className={done[k] ? "on" : ""}>
          <button type="button" className="tr-tick" aria-pressed={!!done[k]} aria-label={`${s.name} done`} onClick={() => toggle(k)}>✓</button>
          <MoveDemo id={demoForStep(s.name)} name={s.name} size="thumb" />
          <div><b>{s.name}</b><span>{s.detail}</span></div>
          {s.seconds ? <button type="button" className="btn sm" onClick={() => timer(s.seconds! * (s.perSide ? 2 : 1), s.name)}>{clock(s.seconds * (s.perSide ? 2 : 1))}</button> : null}
        </li>
      ))}
    </ul>
  );
}

/* ---------------- GPS route for outdoor runs ---------------- */

const R = 6371000;
function meters(a: [number, number], b: [number, number]) {
  const toR = (d: number) => (d * Math.PI) / 180;
  const dLat = toR(b[0] - a[0]), dLng = toR(b[1] - a[1]);
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(toR(a[0])) * Math.cos(toR(b[0])) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
}

/** Records [lat, lng, seconds] while `recording`; skips poor fixes (>35 m), jitter (<4 m) and impossible jumps (>7 m/s). */
function useRoute(enabled: boolean, recording: boolean, done: boolean) {
  const pts = useRef<[number, number, number][]>([]);
  const t0 = useRef<number | null>(null);
  const rec = useRef(recording); rec.current = recording;
  const [m, setM] = useState(0);
  const [status, setStatus] = useState<"off" | "waiting" | "ok" | "denied" | "unsupported">("off");
  useEffect(() => {
    if (!enabled || done) return;
    if (!("geolocation" in navigator)) { setStatus("unsupported"); return; }
    setStatus((st) => (st === "ok" ? st : "waiting"));
    const id = navigator.geolocation.watchPosition((p) => {
      if (p.coords.accuracy > 35) return;
      setStatus("ok");
      if (!rec.current) return;
      t0.current ??= p.timestamp;
      const pt: [number, number, number] = [p.coords.latitude, p.coords.longitude, Math.round((p.timestamp - t0.current) / 1000)];
      const last = pts.current.at(-1);
      if (last) {
        const d = meters([last[0], last[1]], [pt[0], pt[1]]);
        if (d < 4 || d / Math.max(1, pt[2] - last[2]) > 7) return;
        setM((x) => x + d);
      }
      pts.current.push(pt);
    }, (e) => setStatus(e.code === 1 ? "denied" : "waiting"), { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 });
    return () => navigator.geolocation.clearWatch(id);
  }, [enabled, done]);
  /** At most ~400 points, 5 decimals (~1 m): a 30-minute run stays a few KB. */
  const track = () => {
    const a = pts.current, step = Math.max(1, Math.ceil(a.length / 400));
    return a.filter((_, i) => i % step === 0 || i === a.length - 1).map(([la, ln, t]) => [Math.round(la * 1e5) / 1e5, Math.round(ln * 1e5) / 1e5, t]);
  };
  return { km: m / 1000, status, track, points: () => pts.current.length };
}

/* ---------------- guided (run/walk and mobility) ---------------- */

export function GuidedSession({ kind, phases, today, week, plan, intro, pain, doneToday }: {
  kind: "run" | "mobility" | "posture"; phases: Phase[]; today: string; week: number; plan: string; intro: string; pain: string; doneToday: boolean;
}) {
  const router = useRouter();
  const [voice, setVoice] = useState(true);
  const g = useGuided(phases, (p, i) => {
    if (i >= phases.length) { say(kind === "run" ? "Done. Great work. Walk it out and save your run." : kind === "posture" ? "Done. Back to work." : "Routine done.", voice); return; }
    if (p.kind === "jog") { beep(2, 988); buzz([250, 100, 250]); say(`Jog, ${spoken(p.seconds)}`, voice); }
    else if (p.kind === "walk") { beep(1, 660, 400); buzz(500); say(`${p.label}, ${spoken(p.seconds)}`, voice); }
    else { beep(1, 880); buzz(200); say(p.label, voice); }
  });
  useWakeLock(g.running);
  const save = useSave();
  const [km, setKm] = useState("");
  const [gpsOn, setGpsOn] = useState(kind === "run");
  const route = useRoute(kind === "run" && gpsOn && g.started, g.running, g.over);
  useEffect(() => { if (g.over && kind === "run" && !km && route.km >= 0.05) setKm(String(Math.round(route.km * 100) / 100)); }, [g.over]); // eslint-disable-line react-hooks/exhaustive-deps
  const pace = route.km >= 0.2 && g.elapsed ? g.elapsed / 60 / route.km : null;
  const total = phases.reduce((a, p) => a + p.seconds, 0);
  const passed = phases.slice(0, g.i).reduce((a, p) => a + p.seconds, 0) + ((phases[g.i]?.seconds ?? 0) - g.left);
  const cur = phases[g.i];

  if (g.over && kind === "posture") return (
    <div className="card tr-saved"><b>Done. Back to work, a bit straighter.</b><Link className="btn" href="/health/train">Training</Link></div>
  );
  if (g.over && kind === "mobility") return (
    <div className="card tr-saved">
      <b>Routine done.</b>
      <button className="btn primary" disabled={save.busy} onClick={async () => { if (await save.call("POST", "/api/health/mobility", { day: today, done: true })) router.push("/health/train"); }}>Tick today&apos;s mobility</button>
      {save.error && <p className="err">{save.error}</p>}
    </div>
  );

  return (
    <>
      {doneToday && kind !== "posture" && <p className="tr-note">{kind === "run" ? "You already logged a run today." : "Mobility is already ticked today."}</p>}
      {!g.started && <p className="lede" style={{ marginTop: 0 }}>{intro}</p>}
      {!g.over && (
        <div className={`tr-guide ${cur?.kind ?? ""}`}>
          <small>{g.started ? `Step ${g.i + 1} of ${phases.length}` : "Ready"}</small>
          <b className="tr-phase">{cur?.label}</b>
          {cur && <MoveDemo id={demoForStep(cur.label)} name={cur.label} />}
          <span className="tr-clock">{clock(Math.ceil(g.left))}</span>
          {cur?.detail && <p>{cur.detail}</p>}
          <div className="tr-prog"><i style={{ width: `${(passed / total) * 100}%` }} /></div>
          <p className="tr-next">{phases[g.i + 1] ? `Next: ${phases[g.i + 1].label} ${clock(phases[g.i + 1].seconds)}` : "Last step"}{g.started ? ` · ${clock(g.elapsed)} elapsed` : ` · ${Math.round(total / 60)} min in total`}</p>
          <div className="tr-ctl">
            {g.running ? <button className="btn" onClick={g.pause}>Pause</button> : <button className="btn primary" onClick={g.start}>{g.started ? "Resume" : "Start"}</button>}
            {g.started && <button className="btn" onClick={g.skip}>Skip step</button>}
            {g.started && <button className="btn" onClick={g.finish}>Finish</button>}
          </div>
          {kind === "run" && gpsOn && g.started && (
            <p className="tr-gps">{route.status === "ok" ? <>GPS <b>{route.km.toFixed(2)} km</b>{pace ? ` · ${Math.floor(pace)}:${String(Math.round((pace % 1) * 60)).padStart(2, "0")} /km overall` : ""}</>
              : route.status === "denied" ? "Location is blocked for this site, so no route. Allow it in Chrome's site settings."
              : route.status === "unsupported" ? "This browser has no GPS." : "Waiting for a GPS fix…"}</p>
          )}
          <label className="tr-voice"><input type="checkbox" checked={voice} onChange={(e) => setVoice(e.target.checked)} /> Spoken cues (keep the screen on, volume up)</label>
          {kind === "run" && !g.started && <label className="tr-voice"><input type="checkbox" checked={gpsOn} onChange={(e) => setGpsOn(e.target.checked)} /> Record distance and route with GPS</label>}
        </div>
      )}
      {!g.started && (
        <ol className="tr-phases">{phases.map((p, k) => <li key={k} className={p.kind}><b>{p.label}</b> <span>{clock(p.seconds)}</span>{p.detail && kind === "mobility" ? <small>{p.detail}</small> : null}</li>)}</ol>
      )}
      {kind === "run" && g.over && (
        <>
          <p className="tr-pain">{pain}</p>
          <Finish kind="run" minutes={Math.max(1, Math.round((g.elapsed || total) / 60))}
            extra={<label className="tr-km">{route.km >= 0.05 ? "Distance (from GPS, correct it if your watch says otherwise)" : "Distance, if your watch or phone measured it"}<input className="inp" inputMode="decimal" placeholder="km (optional)" value={km} onChange={(e) => setKm(e.target.value.replace(/[^\d.,]/g, "").replace(",", "."))} /></label>}
            onSave={async (f) => {
              const err = await postLog({ goalKey: "run", value: km ? Number(km) : 0, day: today, clientId: `run-${today}-${g.elapsed}-${Date.now() % 100000}`,
                meta: { minutes: Math.max(1, Math.round((g.elapsed || total) / 60)), week, plan, effort: f.effort, pain: f.pain, painWhere: f.painWhere || undefined, notes: f.notes || undefined, kmUnknown: !km || undefined,
                  ...(route.points() >= 2 ? { track: route.track(), gpsKm: Math.round(route.km * 100) / 100 } : {}) } });
              if (err) { save.setError(err); return false; }
              router.refresh(); return true;
            }} />
          {save.error && <p className="err">{save.error}</p>}
        </>
      )}
    </>
  );
}
const spoken = (s: number) => (s >= 60 ? `${Math.floor(s / 60)} minute${s >= 120 ? "s" : ""}${s % 60 ? ` ${s % 60} seconds` : ""}` : `${s} seconds`);

/* ---------------- settings ---------------- */

export function StartDate({ start }: { start: string }) {
  const save = useSave();
  const [v, setV] = useState(start);
  return (
    <details className="olddigest">
      <summary>Block start: week of {start}</summary>
      <div className="hl-nums">
        <label>Start date (its Monday is week 1)<input className="inp" type="date" value={v} onChange={(e) => setV(e.target.value)} /></label>
        <button className="btn primary sm" disabled={save.busy || !v} onClick={() => save.call("PATCH", "/api/health/training", { start: v })}>Save</button>
      </div>
      {save.error && <p className="err">{save.error}</p>}
    </details>
  );
}
