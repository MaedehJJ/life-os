"use client";
import { useRef, useState } from "react";
import { useSave } from "@/lib/useSave";

async function toJpeg(file: File, max: number, quality: number): Promise<string> {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale); c.height = Math.round(bmp.height * scale);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return c.toDataURL("image/jpeg", quality);
}

export function PhotoSlot({ pose, id }: { pose: "front" | "side"; id: number | null }) {
  const save = useSave();
  const input = useRef<HTMLInputElement>(null);
  const [reading, setReading] = useState(false);
  const pick = async (f?: File) => {
    if (!f) return;
    setReading(true);
    try {
      let photo = await toJpeg(f, 1080, 0.78);
      if (photo.length > 880_000) photo = await toJpeg(f, 900, 0.65);
      await save.call("POST", "/api/health/photos", { pose, photo });
    } catch { save.setError("That photo couldn't be read."); }
    finally { setReading(false); if (input.current) input.current.value = ""; }
  };
  return (
    <div className="bd-slot">
      {id
        ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={`/api/health/photos/${id}`} alt={`${pose} photo this month`} />
        : <button type="button" className="hl-cam bd-empty" onClick={() => input.current?.click()} disabled={reading || save.busy}>
            <span aria-hidden>📷</span>{reading || save.busy ? "Saving…" : `Add ${pose} photo`}
          </button>}
      <div className="bd-bar">
        <b>{pose === "front" ? "Front" : "Side"}</b>
        {id && <button className="lnk" onClick={() => input.current?.click()} disabled={reading || save.busy}>Replace</button>}
        {id && <button className="lnk danger" disabled={save.busy} onClick={() => save.call("DELETE", `/api/health/photos/${id}`)}>Delete</button>}
      </div>
      <input ref={input} type="file" accept="image/*" capture="user" hidden onChange={(e) => pick(e.target.files?.[0])} />
      {save.error && <p className="err">{save.error}</p>}
    </div>
  );
}

type M = { ym: string; label: string; front: number | null; side: number | null };
export function Compare({ months }: { months: M[] }) {
  const [a, setA] = useState(months[0].ym);
  const [b, setB] = useState(months.at(-1)!.ym);
  const [pose, setPose] = useState<"front" | "side">("front");
  const A = months.find((m) => m.ym === a)!, B = months.find((m) => m.ym === b)!;
  const img = (m: M) => (m[pose] ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={`/api/health/photos/${m[pose]}`} alt={`${pose}, ${m.label}`} /> : <div className="bd-none">No {pose} photo</div>);
  return (
    <div className="card bd-compare">
      <div className="bd-ctl">
        <select className="inp" value={a} onChange={(e) => setA(e.target.value)} aria-label="Earlier month">{months.map((m) => <option key={m.ym} value={m.ym}>{m.label}</option>)}</select>
        <div className="seg">{(["front", "side"] as const).map((p) => <button key={p} className="chip" aria-pressed={pose === p} onClick={() => setPose(p)}>{p === "front" ? "Front" : "Side"}</button>)}</div>
        <select className="inp" value={b} onChange={(e) => setB(e.target.value)} aria-label="Later month">{months.map((m) => <option key={m.ym} value={m.ym}>{m.label}</option>)}</select>
      </div>
      <div className="bd-pair"><figure>{img(A)}<figcaption>{A.label}</figcaption></figure><figure>{img(B)}<figcaption>{B.label}</figcaption></figure></div>
    </div>
  );
}

export function Measure({ waist, hips }: { waist: number | null; hips: number | null }) {
  const save = useSave();
  const [w, setW] = useState(""), [h, setH] = useState("");
  const n = (v: string) => Number(v.replace(",", "."));
  return (
    <div className="card hl-body-log">
      <div className="hl-nums">
        <label>Waist (cm)<input className="inp" inputMode="decimal" placeholder={waist != null ? `last ${waist}` : "cm"} value={w} onChange={(e) => setW(e.target.value.replace(/[^\d.,]/g, ""))} /></label>
        <label>Hips (cm)<input className="inp" inputMode="decimal" placeholder={hips != null ? `last ${hips}` : "cm"} value={h} onChange={(e) => setH(e.target.value.replace(/[^\d.,]/g, ""))} /></label>
      </div>
      <button className="btn primary sm" disabled={save.busy || (!w && !h)}
        onClick={async () => { if (await save.call("POST", "/api/body", { ...(w ? { waist_cm: n(w) } : {}), ...(h ? { hips_cm: n(h) } : {}) })) { setW(""); setH(""); } }}>Save today</button>
      {save.error && <p className="err">{save.error}</p>}
    </div>
  );
}
