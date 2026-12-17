"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { send, uid } from "@/lib/sync";
import { Glyph } from "./glyphs";

export type QuickGoal = { key: string; title: string; kind: "tap" | "minutes"; tapValue: number | null };

function mealNow() {
  const h = new Date().getHours() + new Date().getMinutes() / 60;
  return h < 10.5 ? "breakfast" : h >= 11.5 && h < 14.5 ? "lunch" : h >= 17 && h < 21 ? "dinner" : "snack";
}
async function toJpeg(file: File, max: number, quality: number) {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return c.toDataURL("image/jpeg", quality);
}
const ICON: Record<string, string> = { gym: "gym", roadmap: "roadmap", curiosity: "curiosity", dutch: "dutch", duolingo: "duolingo", video: "creative", datenight: "datenight" };

/** Floating + button: the fast entries from any page (meal photo, weight, training, quick goal logs). */
export default function QuickAdd({ goals }: { goals: QuickGoal[] }) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [mins, setMins] = useState<QuickGoal | null>(null);
  const [weight, setWeight] = useState<string | null>(null);
  const [idea, setIdea] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pic, setPic] = useState<{ full: string; thumb: string; meal: string; note: string } | null>(null);
  const cam = useRef<HTMLInputElement>(null);

  useEffect(() => { setOpen(false); setMins(null); setWeight(null); setIdea(null); setPic(null); }, [path]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 3200); return () => clearTimeout(t); }, [toast]);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", esc); return () => window.removeEventListener("keydown", esc);
  }, [open]);
  // Guided sessions have their own bottom bar and timer; keep the screen clear there.
  if (/^\/health\/train\/.+/.test(path)) return null;

  const done = (msg: string) => { setOpen(false); setMins(null); setWeight(null); setIdea(null); setPic(null); setToast(msg); router.refresh(); };
  const logGoal = async (g: QuickGoal, value: number) => {
    const ok = await send({ method: "POST", url: "/api/logs", body: { goalKey: g.key, value, clientId: uid() } });
    done(ok ? `${g.title}: logged${g.kind === "minutes" ? ` ${value} min` : ""}` : `${g.title}: saved offline, syncs later`);
  };
  // Step 1: read and shrink the photo, then ask for a note before anything is uploaded.
  const photo = async (f?: File) => {
    if (!f) return;
    setBusy(true);
    try {
      let full = await toJpeg(f, 1024, 0.72);
      if (full.length > 650_000) full = await toJpeg(f, 800, 0.6);
      const thumb = await toJpeg(f, 240, 0.65);
      setPic({ full, thumb, meal: mealNow(), note: "" }); setOpen(true);
    } catch { setToast("Couldn't read that photo."); }
    finally { setBusy(false); if (cam.current) cam.current.value = ""; }
  };
  // Step 2: save photo + note; the 6-hourly Claude run reads the note alongside the photo.
  const savePic = async () => {
    if (!pic) return;
    setBusy(true);
    try {
      const r = await fetch("/api/food", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ meal: pic.meal, note: pic.note.trim() || undefined, photo: pic.full, thumb: pic.thumb, clientId: uid() }) });
      done(r.ok ? "Meal saved. Claude adds the calories at the next run." : "Couldn't save the photo. Try again from Health.");
    } catch { done("Couldn't save the photo. Try again from Health."); }
    finally { setBusy(false); }
  };
  const saveWeight = async () => {
    const v = Number((weight ?? "").replace(",", "."));
    if (!(v >= 30 && v <= 250)) return;
    const ok = await send({ method: "POST", url: "/api/body", body: { weight_kg: v } });
    done(ok ? `Weight ${v} kg saved` : "Weight saved offline, syncs later");
  };

  const saveIdea = async () => {
    const title = (idea ?? "").trim();
    if (!title) return;
    const ok = await send({ method: "POST", url: "/api/videos", body: { title, clientId: uid() } });
    done(ok ? "Idea added to your YouTube inbox" : "Idea saved offline, syncs later");
  };

  return (
    <>
      {open && <div className="qa-scrim" onClick={() => setOpen(false)} />}
      {open && (
        <div className="qa-sheet" role="dialog" aria-label="Quick add">
          {pic ? (
            <form className="qa-sub" onSubmit={(e) => { e.preventDefault(); savePic(); }}>
              <div className="qa-pic">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={pic.thumb} alt="Your meal" />
                <div className="qa-chips">{["breakfast", "lunch", "dinner", "snack"].map((m) => (
                  <button type="button" key={m} className={`chip ${pic.meal === m ? "on" : ""}`} onClick={() => setPic({ ...pic, meal: m })}>{m}</button>
                ))}</div>
              </div>
              <label className="qa-note">
                <b>Note for Claude</b>
                <textarea className="inp" rows={3} autoFocus value={pic.note} onChange={(e) => setPic({ ...pic, note: e.target.value })}
                  placeholder="What it is and how much, e.g. ghormeh sabzi, 1 cup rice, cooked with 1 tbsp oil, left half the bread" />
                <small>Claude trusts your note over what the photo seems to show.</small>
              </label>
              <div className="qa-row"><button type="button" className="lnk" onClick={() => setPic(null)}>Cancel</button><button className="btn primary sm" disabled={busy}>{busy ? "Saving…" : "Save meal"}</button></div>
            </form>
          ) : mins ? (
            <div className="qa-sub">
              <b>{mins.title}: how many minutes?</b>
              <div className="qa-chips">{[15, 30, 45, 60, 90].map((m) => <button key={m} className="chip" onClick={() => logGoal(mins, m)}>{m}</button>)}</div>
              <button className="lnk" onClick={() => setMins(null)}>Back</button>
            </div>
          ) : weight != null ? (
            <form className="qa-sub" onSubmit={(e) => { e.preventDefault(); saveWeight(); }}>
              <b>Weight this morning</b>
              <div className="qa-row"><input className="inp" autoFocus inputMode="decimal" placeholder="kg" value={weight} onChange={(e) => setWeight(e.target.value.replace(/[^\d.,]/g, ""))} /><button className="btn primary sm">Save</button></div>
              <button type="button" className="lnk" onClick={() => setWeight(null)}>Back</button>
            </form>
          ) : idea != null ? (
            <form className="qa-sub" onSubmit={(e) => { e.preventDefault(); saveIdea(); }}>
              <b>A YouTube idea</b>
              <div className="qa-row"><input className="inp" autoFocus maxLength={120} placeholder="e.g. A slow Sunday in Utrecht" value={idea} onChange={(e) => setIdea(e.target.value)} /><button className="btn primary sm" disabled={!idea.trim()}>Add</button></div>
              <div className="qa-row"><button type="button" className="lnk" onClick={() => setIdea(null)}>Back</button><Link className="lnk" href="/roadmap/youtube">Open pipeline</Link></div>
            </form>
          ) : (
            <>
              <p className="qa-h">Health</p>
              <div className="qa-grid">
                <button className="qa-item" disabled={busy} onClick={() => cam.current?.click()}><Glyph name="camera" /><span>{busy ? "Reading…" : "Meal photo"}</span></button>
                <Link className="qa-item" href="/health"><Glyph name="plus" /><span>Meal, typed</span></Link>
                <button className="qa-item" onClick={() => setWeight("")}><Glyph name="scale" /><span>Weight</span></button>
                <Link className="qa-item" href="/health/train"><Glyph name="gym" /><span>Today&apos;s training</span></Link>
                <Link className="qa-item" href="/health/train/run"><Glyph name="run" /><span>Run timer</span></Link>
                <Link className="qa-item" href="/health/train/posture"><Glyph name="stretch" /><span>Desk break</span></Link>
              </div>
              <p className="qa-h">Create</p>
              <div className="qa-grid">
                <button className="qa-item" onClick={() => setIdea("")}><Glyph name="creative" /><span>YouTube idea</span></button>
                <Link className="qa-item" href="/roadmap/youtube"><Glyph name="roadmap" /><span>Video pipeline</span></Link>
              </div>
              {goals.length > 0 && <>
                <p className="qa-h">Quick log</p>
                <div className="qa-grid">
                  {goals.map((g) => (
                    <button key={g.key} className="qa-item" onClick={() => (g.kind === "minutes" ? setMins(g) : logGoal(g, g.tapValue ?? 1))}>
                      <Glyph name={ICON[g.key] ?? "today"} /><span>{g.title}</span>
                    </button>
                  ))}
                </div>
              </>}
            </>
          )}
        </div>
      )}
      <input ref={cam} type="file" accept="image/*" capture="environment" hidden onChange={(e) => photo(e.target.files?.[0])} />
      <button className={`qa-fab ${open ? "on" : ""}`} aria-label={open ? "Close quick add" : "Quick add"} aria-expanded={open} onClick={() => { setOpen((o) => !o); setMins(null); setWeight(null); setIdea(null); setPic(null); }}>
        <Glyph name="plus" />
      </button>
      {toast && <div className="qa-toast" role="status">{toast}</div>}
    </>
  );
}
