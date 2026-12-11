"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import ResourceList from "@/components/ResourceList";
import type { Resource } from "@/lib/resources";

export type Group = {
  id: string; kind: "sprint" | "dutch"; tier: number; tierName: string; title: string; current: boolean; parked: boolean;
  items: { key: string; label: string; done: boolean; python: boolean; resources: Resource[] }[];
};

const TIER_COL: Record<number, string> = { 0: "#2f4f8f", 1: "#d6e6bd", 2: "#cfdbe6", 3: "#f4d98e", 4: "#ebc2a2" };
const FILTERS = [
  { id: "all", label: "All" }, { id: "now", label: "This sprint" }, { id: "dutch", label: "Dutch" }, { id: "python", label: "Python" },
  { id: "t1", label: "Agentic" }, { id: "t2", label: "Azure" }, { id: "t3", label: "Evaluation" }, { id: "t4", label: "Tier 4" },
] as const;
type F = (typeof FILTERS)[number]["id"];

export default function ResourcesClient({ groups }: { groups: Group[] }) {
  const [f, setF] = useState<F>("all");
  const [q, setQ] = useState("");
  const total = groups.reduce((a, g) => a + g.items.length, 0);
  const links = groups.reduce((a, g) => a + g.items.reduce((b, i) => b + i.resources.length, 0), 0);
  const free = useMemo(() => {
    const kinds = new Map<string, number>();
    groups.forEach((g) => g.items.forEach((i) => i.resources.forEach((r) => kinds.set(r.type, (kinds.get(r.type) ?? 0) + 1))));
    return kinds;
  }, [groups]);

  const needle = q.trim().toLowerCase();
  const shown = groups.map((g) => {
    const inFilter = f === "all" || (f === "now" && g.current) || (f === "dutch" && g.kind === "dutch") ||
      (f === "python" && g.items.some((i) => i.python)) || (f.startsWith("t") && g.kind === "sprint" && g.tier === Number(f.slice(1)));
    if (!inFilter) return null;
    const items = g.items.filter((i) => (f !== "python" || i.python) && (!needle ||
      `${g.title} ${i.label} ${i.resources.map((r) => `${r.title} ${r.type}`).join(" ")}`.toLowerCase().includes(needle)));
    return items.length ? { ...g, items } : null;
  }).filter((g): g is Group => !!g);

  let lastTier = -1;
  return (
    <main>
      <section className="page-hero">
        <div className="wrap">
          <p className="eyebrow">Learn from</p>
          <h1>Resources</h1>
          <p>Three resources for every study item on the roadmap and every part of Dutch, mixed where possible: a course or docs, a book or deep article, and something to watch or practise. Each link was found by web search on 11 Dec 2026.</p>
          <div className="kpis">
            <div className="kpi"><b>{total}</b><span>things to learn</span></div>
            <div className="kpi"><b>{links}</b><span>resources</span></div>
            <div className="kpi"><b>{(free.get("course") ?? 0) + (free.get("video") ?? 0)}</b><span>courses and videos</span></div>
            <div className="kpi"><b>{(free.get("practice") ?? 0)}</b><span>hands-on practice</span></div>
          </div>
          <div className="navrow"><Link href="/roadmap/ai">AI roadmap</Link><Link href="/roadmap/dutch">Dutch roadmap</Link></div>
        </div>
      </section>

      <section className="sec" style={{ paddingBottom: 40 }}>
        <div className="wrap">
          <div className="resbar">
            <div className="pills" role="group" aria-label="Filter">
              {FILTERS.map((x) => <button key={x.id} className={`pill${f === x.id ? " on" : ""}`} aria-pressed={f === x.id} onClick={() => setF(x.id)}>{x.label}</button>)}
            </div>
            <input type="search" className="ressearch" placeholder="Search, e.g. asyncio, Bicep, pronunciation" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search resources" />
          </div>
          {!shown.length && <p className="lede">Nothing matches. Try another word or filter.</p>}
          <div className="sprints">
            {shown.map((g) => {
              const head = g.kind === "sprint" && g.tier !== lastTier ? <p className="tierhead">Tier {g.tier} · {g.tierName}</p> : null;
              if (g.kind === "sprint") lastTier = g.tier;
              const open = !!needle || f !== "all" || g.current || g.kind === "dutch";
              return (
                <div key={g.id} id={g.id}>
                  {head}
                  <details className={`sprint res${g.current ? " current" : ""}${g.parked ? " parked" : ""}`} open={open}>
                    <summary>
                      <span className="num" style={{ background: TIER_COL[g.tier], color: g.kind === "dutch" ? "#fff" : undefined }}>{g.kind === "dutch" ? "NL" : g.tier}</span>
                      <span className="ttl"><b>{g.title}</b><span>{g.items.length} {g.items.length === 1 ? "topic" : "topics"} · {g.items.reduce((a, i) => a + i.resources.length, 0)} resources{g.current ? " · now" : ""}</span></span>
                      <span className="when">{g.items.filter((i) => i.done).length ? `${g.items.filter((i) => i.done).length}/${g.items.length} ✓` : ""}</span>
                    </summary>
                    <div className="sbody">
                      {g.items.map((i) => (
                        <div key={i.key} className={`resitem${i.done ? " done" : ""}`}>
                          <p className="reslabel">{i.python && <span className="pytag">Python</span>}{i.label}{i.done && <span className="muted"> ✓</span>}</p>
                          <ResourceList items={i.resources} />
                        </div>
                      ))}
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
