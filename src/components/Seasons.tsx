"use client";
import Link from "next/link";
import { useState } from "react";

type Area = { key: string; name: string; short: string | null; colour: string; id: number };
type Season = { quarter: number; name: string; theme: string; months: string; colour: string };
type Item = { id: number; quarter: number | null; areaId: number | null; title: string; gate: boolean; done: boolean };

const ICONS: Record<number, React.ReactNode> = {
  1: <path d="M22 6v32M8 14l28 16M8 30l28-16" stroke="#1d2416" strokeWidth="2.5" strokeLinecap="round" fill="none" />,
  2: <><path d="M22 40V20" stroke="#1d2416" strokeWidth="2.5" strokeLinecap="round" /><path d="M22 22c0-8 6-13 14-13 0 8-6 13-14 13zM22 26c0-7-5-11-12-11 0 7 5 11 12 11z" fill="#1d2416" /></>,
  3: <><circle cx="22" cy="22" r="8" fill="#1d2416" /><path d="M22 4v6M22 34v6M4 22h6M34 22h6M9 9l4 4M31 31l4 4M35 9l-4 4M13 31l-4 4" stroke="#1d2416" strokeWidth="2.5" strokeLinecap="round" /></>,
  4: <><path d="M10 34C10 18 20 8 36 8c0 16-10 26-26 26z" fill="#1d2416" /><path d="M8 38l18-18" stroke="#f4f6ef" strokeWidth="2" strokeLinecap="round" /></>,
};

export default function Seasons({ areas, seasons, items }: { areas: Area[]; seasons: Season[]; items: Item[] }) {
  const [filter, setFilter] = useState<string>("all");
  const byId = new Map(areas.map((a) => [a.id, a]));
  return (
    <>
      <div className="chips" role="group" aria-label="Show one area">
        <button className="chip" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>All areas</button>
        {areas.map((a) => (
          <button key={a.key} className="chip" aria-pressed={filter === a.key} onClick={() => setFilter(a.key)}>
            <span className="dot" style={{ background: a.colour }} />{a.short || a.name}
          </button>
        ))}
      </div>
      <div className="grid4">
        {seasons.map((s) => (
          <article className="season" key={s.quarter}>
            <div className="shead" style={{ background: s.colour }}>
              <h3>{s.name} · {s.theme}</h3><small>{s.months}</small>
              <svg viewBox="0 0 44 44" aria-hidden="true">{ICONS[s.quarter]}</svg>
            </div>
            <ul className="items">
              {items.filter((x) => x.quarter === s.quarter).map((x) => {
                if (x.gate) return <li key={x.id} className="gate"><span className="diamond" />{x.title}</li>;
                const a = x.areaId ? byId.get(x.areaId) : undefined;
                const dim = filter !== "all" && filter !== a?.key;
                return (
                  <li key={x.id} className={dim ? "dim" : undefined}>
                    <Link href={a ? `/area/${a.key}` : "#"} className={x.done ? "done" : undefined} title={a ? `Open ${a.name}` : undefined}>
                      <span className="dot" style={{ background: a?.colour ?? "var(--line)" }} /><span>{x.title}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </article>
        ))}
      </div>
    </>
  );
}
