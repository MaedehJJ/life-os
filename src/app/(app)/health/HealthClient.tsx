"use client";
import { useRef, useState } from "react";
import { useSave } from "@/lib/useSave";
import type { FoodItem } from "@/db/schema";

type Meal = "breakfast" | "lunch" | "dinner" | "snack";
const MEALS: Meal[] = ["breakfast", "lunch", "dinner", "snack"];
const cap = (s: string) => s[0].toUpperCase() + s.slice(1);

function mealNow(): Meal {
  const h = new Date().getHours() + new Date().getMinutes() / 60;
  if (h < 10.5) return "breakfast";
  if (h >= 11.5 && h < 14.5) return "lunch";
  if (h >= 17 && h < 21) return "dinner";
  return "snack";
}

/** Downscale on the phone: a 4 MB camera photo becomes ~150 KB, enough for Claude to judge portions. */
async function toJpeg(file: File, max: number, quality: number): Promise<string> {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return c.toDataURL("image/jpeg", quality);
}

export function MealLogger() {
  const save = useSave();
  const [meal, setMeal] = useState<Meal>(mealNow);
  const [note, setNote] = useState("");
  const [photo, setPhoto] = useState<{ full: string; thumb: string } | null>(null);
  const [known, setKnown] = useState(false);
  const [kcal, setKcal] = useState("");
  const [protein, setProtein] = useState("");
  const [reading, setReading] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const pick = async (f?: File) => {
    if (!f) return;
    setReading(true); save.setError(null);
    try {
      let full = await toJpeg(f, 1024, 0.72);
      if (full.length > 650_000) full = await toJpeg(f, 800, 0.6);
      setPhoto({ full, thumb: await toJpeg(f, 240, 0.65) });
    } catch { save.setError("That photo couldn't be read. Try another one."); }
    finally { setReading(false); if (input.current) input.current.value = ""; }
  };

  const submit = async () => {
    const body = {
      meal, note: note.trim() || null, photo: photo?.full ?? null, thumb: photo?.thumb ?? null,
      kcal: known && kcal ? Number(kcal) : null, protein_g: known && protein ? Number(protein) : null,
      clientId: crypto.randomUUID(),
    };
    const r = await save.call("POST", "/api/food", body);
    if (r) {
      setDone(body.kcal != null ? "Logged." : "Logged. Claude adds the calories at the next run.");
      setNote(""); setPhoto(null); setKcal(""); setProtein(""); setKnown(false);
      setTimeout(() => setDone(null), 4000);
    }
  };

  const ready = !!photo || !!note.trim() || (known && !!kcal);
  return (
    <div className="card hl-log">
      <div className="hl-meals" role="radiogroup" aria-label="Meal">
        {MEALS.map((m) => <button key={m} type="button" className="chip" role="radio" aria-checked={meal === m} aria-pressed={meal === m} onClick={() => setMeal(m)}>{cap(m)}</button>)}
      </div>
      <div className="hl-photo">
        {photo
          ? <div className="hl-prev">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={photo.thumb} alt="Your meal" /><button type="button" className="btn sm" onClick={() => setPhoto(null)}>Remove</button></div>
          : <button type="button" className="hl-cam" onClick={() => input.current?.click()} disabled={reading}>
              <span aria-hidden>📷</span>{reading ? "Reading photo…" : "Take or choose a photo"}
            </button>}
        <input ref={input} type="file" accept="image/*" capture="environment" hidden onChange={(e) => pick(e.target.files?.[0])} />
      </div>
      <textarea className="inp hl-note" rows={2} placeholder="Note for Claude: what it is and how much, e.g. ghormeh sabzi, 1 cup rice, 1 tbsp oil, left half the bread" value={note} onChange={(e) => setNote(e.target.value)} aria-label="Note for Claude" maxLength={400} />
      <label className="hl-known"><input type="checkbox" checked={known} onChange={(e) => setKnown(e.target.checked)} /> I know the calories</label>
      {known && (
        <div className="hl-nums">
          <input className="inp" inputMode="numeric" placeholder="kcal" value={kcal} onChange={(e) => setKcal(e.target.value.replace(/[^\d]/g, ""))} aria-label="Calories" />
          <input className="inp" inputMode="numeric" placeholder="protein g" value={protein} onChange={(e) => setProtein(e.target.value.replace(/[^\d.]/g, ""))} aria-label="Protein in grams" />
        </div>
      )}
      <button className="btn primary" disabled={!ready || save.busy || reading} onClick={submit}>{save.busy ? "Saving…" : "Log meal"}</button>
      {save.error && <p className="err">{save.error}</p>}
      {done && <p className="hl-ok" role="status">{done}</p>}
    </div>
  );
}

type Row = {
  id: number; meal: string; note: string | null; thumb: string | null; status: string; kcal: number | null; proteinG: number | null;
  carbsG: number | null; fatG: number | null; items: FoodItem[] | null; confidence: string | null; aiNote: string | null;
};

export function FoodList({ rows }: { rows: Row[] }) {
  if (!rows.length) return <p className="empty">Nothing logged yet today.</p>;
  return <div className="hl-list">{rows.map((r) => <FoodRow key={r.id} r={r} />)}</div>;
}

function FoodRow({ r }: { r: Row }) {
  const save = useSave();
  const [edit, setEdit] = useState(false);
  const [kcal, setKcal] = useState(r.kcal?.toString() ?? "");
  const [protein, setProtein] = useState(r.proteinG != null ? String(Math.round(r.proteinG)) : "");
  return (
    <article className={`hl-item ${r.status}`}>
      {r.thumb ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={r.thumb} alt="" /> : <span className="hl-noimg" aria-hidden>🍽</span>}
      <div className="hl-body">
        <small>{cap(r.meal)}{r.status === "estimated" && r.confidence ? ` · Claude's estimate, ${r.confidence} confidence` : r.status === "manual" ? " · your numbers" : ""}</small>
        {r.note && <b>{r.note}</b>}
        {r.status === "pending"
          ? <p className="hl-wait">Waiting for Claude&apos;s estimate</p>
          : <p className="hl-num"><b>{r.kcal?.toLocaleString("en-GB")} kcal</b>{r.proteinG != null && ` · ${Math.round(r.proteinG)} g protein`}{r.carbsG != null && ` · ${Math.round(r.carbsG)} g carbs`}{r.fatG != null && ` · ${Math.round(r.fatG)} g fat`}</p>}
        {(r.items?.length || r.aiNote) ? (
          <details className="hl-more">
            <summary>What Claude saw</summary>
            {r.items?.length ? <ul>{r.items.map((it, i) => <li key={i}>{it.name}{it.grams ? `, ~${it.grams} g` : ""}: {it.kcal} kcal{it.protein != null ? `, ${it.protein} g protein` : ""}</li>)}</ul> : null}
            {r.aiNote && <p>{r.aiNote}</p>}
          </details>
        ) : null}
        {edit ? (
          <div className="hl-nums" style={{ marginTop: 8 }}>
            <input className="inp" inputMode="numeric" value={kcal} onChange={(e) => setKcal(e.target.value.replace(/[^\d]/g, ""))} aria-label="Calories" placeholder="kcal" />
            <input className="inp" inputMode="numeric" value={protein} onChange={(e) => setProtein(e.target.value.replace(/[^\d.]/g, ""))} aria-label="Protein in grams" placeholder="protein g" />
            <button className="btn primary sm" disabled={!kcal || save.busy} onClick={async () => { if (await save.call("PATCH", `/api/food/${r.id}`, { kcal: Number(kcal), protein_g: protein ? Number(protein) : null })) setEdit(false); }}>Save</button>
          </div>
        ) : (
          <div className="hl-acts">
            <button className="lnk" onClick={() => setEdit(true)}>{r.status === "pending" ? "Enter numbers" : "Correct"}</button>
            {r.status !== "pending" && r.note && <button className="lnk" disabled={save.busy} onClick={() => save.call("PATCH", `/api/food/${r.id}`, { reestimate: true })}>Ask Claude again</button>}
            <button className="lnk danger" disabled={save.busy} onClick={() => save.call("DELETE", `/api/food/${r.id}`)}>Delete</button>
          </div>
        )}
        {save.error && <p className="err">{save.error}</p>}
      </div>
    </article>
  );
}

export function BodyLog({ weight, waist, lastWaist }: { weight: number | null; waist: number | null; lastWaist: { cm: number; day: string } | null }) {
  const save = useSave();
  const [w, setW] = useState(weight?.toString() ?? "");
  const [c, setC] = useState(waist?.toString() ?? "");
  const n = (v: string) => (v.trim() ? Number(v.replace(",", ".")) : null);
  return (
    <div className="card hl-body-log">
      <div className="hl-nums">
        <label>Weight this morning<input className="inp" inputMode="decimal" placeholder="kg" value={w} onChange={(e) => setW(e.target.value.replace(/[^\d.,]/g, ""))} /></label>
        <label>Waist (weekly)<input className="inp" inputMode="decimal" placeholder={lastWaist ? `${lastWaist.cm} on ${lastWaist.day}` : "cm, at the navel"} value={c} onChange={(e) => setC(e.target.value.replace(/[^\d.,]/g, ""))} /></label>
      </div>
      <button className="btn primary sm" disabled={save.busy || (!w && !c)}
        onClick={() => save.call("POST", "/api/body", { ...(w ? { weight_kg: n(w) } : {}), ...(c ? { waist_cm: n(c) } : {}) })}>
        {weight != null || waist != null ? "Update" : "Save"}
      </button>
      {save.error && <p className="err">{save.error}</p>}
    </div>
  );
}

export function Targets({ kcal, protein }: { kcal: number; protein: number }) {
  const save = useSave();
  const [k, setK] = useState(String(kcal));
  const [p, setP] = useState(String(protein));
  return (
    <details className="olddigest hl-targets">
      <summary>Daily targets: {kcal.toLocaleString("en-GB")} kcal, {protein} g protein</summary>
      <p className="lede" style={{ margin: "0 0 10px" }}>Set for about 0.5 kg a week. If your weekly average hasn&apos;t moved after 3 weeks, take off 150 kcal. If it drops much faster and runs feel flat, add some back.</p>
      <div className="hl-nums">
        <label>Calories<input className="inp" inputMode="numeric" value={k} onChange={(e) => setK(e.target.value.replace(/[^\d]/g, ""))} /></label>
        <label>Protein (g)<input className="inp" inputMode="numeric" value={p} onChange={(e) => setP(e.target.value.replace(/[^\d]/g, ""))} /></label>
        <button className="btn primary sm" disabled={save.busy} onClick={() => save.call("PATCH", "/api/health/targets", { kcal: Number(k), protein: Number(p) })}>Save</button>
      </div>
      {save.error && <p className="err">{save.error}</p>}
    </details>
  );
}
