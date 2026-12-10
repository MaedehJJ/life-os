"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { send, uid } from "@/lib/sync";

type G = { id: number; key: string | null; title: string; type: string; period: string; min: number | null; max: number | null;
  unit: string | null; due: string | null; nice: boolean; value: number; from: string; to: string };

export default function AreaGoals({ goals, colour }: { goals: G[]; colour: string }) {
  const router = useRouter();
  const [gs, setGs] = useState(goals);
  const toggle = async (g: G) => {
    const done = g.value === 0;
    setGs((xs) => xs.map((x) => (x.id === g.id ? { ...x, value: done ? 1 : 0 } : x)));
    const ok = done
      ? await send({ method: "POST", url: "/api/logs", body: { goalKey: g.key, clientId: uid() } })
      : await send({ method: "POST", url: "/api/logs/undo", body: { goalKey: g.key, from: g.from, to: g.to } });
    if (ok) router.refresh();
  };
  if (!gs.length) return <p className="empty">No goals yet. <Link href="/goals">Add one</Link>.</p>;
  return (
    <div>
      {gs.map((g) => {
        const yesNo = g.type === "milestone" || g.type === "boolean";
        const h = g.unit === "min";
        const cur = h ? +(g.value / 60).toFixed(1) : g.value;
        const fmt = (n: number | null) => (n == null ? "" : h ? +(n / 60).toFixed(1) : n);
        const tgt = g.max != null && g.max !== g.min ? `${fmt(g.min)}–${fmt(g.max)}` : `${fmt(g.min)}`;
        const pct = Math.min(100, (g.value / (g.max ?? g.min ?? 1)) * 100);
        return (
          <div key={g.id} className={`ln${yesNo && g.value > 0 ? " done" : ""}`}>
            {yesNo ? (
              <label className="lab"><input type="checkbox" className="ck" checked={g.value > 0} onChange={() => toggle(g)} disabled={!g.key} />
                <span>{g.title}{g.due ? ` · by ${g.due}` : g.type === "boolean" ? ` · this ${g.period}` : ""}</span></label>
            ) : (
              <span className="lab" style={{ cursor: "default", flexDirection: "column", alignItems: "stretch", gap: 4 }}>
                <span className="spread"><span>{g.title}</span><b className="small" style={{ fontVariantNumeric: "tabular-nums" }}>{cur} / {tgt}{h ? " h" : g.unit ? ` ${g.unit}` : ""} · {g.period}</b></span>
                <span className="meter" style={{ height: 6 }}><i style={{ width: `${pct}%`, background: g.value >= (g.min ?? Infinity) ? "var(--gold)" : colour }} /></span>
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
