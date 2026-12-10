"use client";
import { useEffect, useRef, useState } from "react";

/* Small SVG charts in the app's own palette. Thin marks, recessive axes, hover tooltip,
   and a table view under each chart so nothing depends on colour or hover alone. */

const PAD = { l: 40, r: 12, t: 14, b: 26 };

/** Draw at the container's real pixel width so 11px text stays 11px on a phone. */
function useWidth() {
  const ref = useRef<HTMLElement>(null);
  const [w, setW] = useState(600);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(Math.max(260, el.clientWidth)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

type Tip = { x: number; y: number; text: string } | null;

function niceMax(v: number) {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  return Math.ceil(v / p) * p;
}

function Axis({ max, h, fmt, W }: { max: number; h: number; fmt: (n: number) => string; W: number }) {
  const ticks = [0, max / 2, max];
  const y = (v: number) => PAD.t + (h - PAD.t - PAD.b) * (1 - v / max);
  return (
    <g>
      {ticks.map((t) => (
        <g key={t}>
          <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} stroke="var(--line)" strokeDasharray={t === 0 ? undefined : "2 4"} />
          <text x={PAD.l - 6} y={y(t) + 4} textAnchor="end" fontSize="11" fill="var(--muted)">{fmt(t)}</text>
        </g>
      ))}
    </g>
  );
}

/** Bars with an optional target band (e.g. 2–3 gym sessions a week). */
export function BarChart({ title, sub, data, colour, band, unit = "", height = 200, labelEvery = 1 }: {
  title: string; sub?: string; data: { label: string; value: number; tip?: string }[]; colour: string;
  band?: { min: number; max: number; label: string }; unit?: string; height?: number; labelEvery?: number;
}) {
  const [tip, setTip] = useState<Tip>(null);
  const [ref, W] = useWidth();
  const max = niceMax(Math.max(band?.max ?? 0, ...data.map((d) => d.value), 1));
  const iw = W - PAD.l - PAD.r, ih = height - PAD.t - PAD.b, bw = iw / Math.max(1, data.length);
  const y = (v: number) => PAD.t + ih * (1 - v / max);
  return (
    <figure className="chart" style={{ margin: 0 }} ref={ref as React.RefObject<HTMLElement>}>
      <p className="ctitle">{title}</p>
      {sub && <p className="csub">{sub}</p>}
      <svg viewBox={`0 0 ${W} ${height}`} role="img" aria-label={title} onMouseLeave={() => setTip(null)}>
        <Axis W={W} max={max} h={height} fmt={(n) => `${+n.toFixed(1)}`} />
        {band && (
          <g>
            <rect x={PAD.l} width={iw} y={y(band.max)} height={Math.max(1, y(band.min) - y(band.max))} fill="var(--gold)" opacity=".16" />
            <text x={W - PAD.r} y={y(band.max) - 4} textAnchor="end" fontSize="11" fontWeight="700" fill="var(--muted)">{band.label}</text>
          </g>
        )}
        {data.map((d, i) => {
          const x = PAD.l + i * bw, w = Math.max(2, Math.min(28, bw - 2)), cx = x + bw / 2;
          const top = y(d.value), hgt = PAD.t + ih - top;
          return (
            <g key={i} onMouseEnter={() => setTip({ x: (cx / W) * 100, y: (top / height) * 100, text: d.tip ?? `${d.label}: ${d.value}${unit}` })}>
              <rect x={x} y={PAD.t} width={bw} height={ih} fill="transparent" />
              {d.value > 0 && <path d={`M${cx - w / 2},${PAD.t + ih} V${top + Math.min(4, hgt)} q0,-4 4,-4 h${w - 8} q4,0 4,4 V${PAD.t + ih} Z`} fill={colour} />}
              {i % labelEvery === 0 && <text x={cx} y={height - 8} textAnchor="middle" fontSize="11" fill="var(--muted)">{d.label}</text>}
            </g>
          );
        })}
      </svg>
      {tip && <div className="tip" style={{ left: `${tip.x}%`, top: `${tip.y}%` }}>{tip.text}</div>}
      <details><summary>Show as a table</summary>
        <table><tbody>{data.map((d, i) => <tr key={i}><th>{d.label}</th><td>{d.tip ?? `${d.value}${unit}`}</td></tr>)}</tbody></table>
      </details>
    </figure>
  );
}

/** Lines over a shared x axis. `dash` draws the plan as a dashed line. */
const FORMATS = {
  num: (n: number) => `${+n.toFixed(1)}`,
  eurk: (n: number) => "€" + (Math.round(n / 100) / 10).toString() + "k",
  score: (n: number) => `${n}`,
};

export function LineChart({ title, sub, labels, series, format = "num", height = 220 }: {
  title: string; sub?: string; labels: string[];
  series: { name: string; colour: string; dash?: boolean; values: (number | null)[] }[];
  format?: keyof typeof FORMATS; height?: number;
}) {
  const fmt = FORMATS[format];
  const [hover, setHover] = useState<number | null>(null);
  const [ref, W] = useWidth();
  const all = series.flatMap((s) => s.values.filter((v): v is number => v != null));
  const max = niceMax(Math.max(1, ...all));
  const iw = W - PAD.l - PAD.r, ih = height - PAD.t - PAD.b;
  const x = (i: number) => PAD.l + (labels.length <= 1 ? iw / 2 : (iw * i) / (labels.length - 1));
  const y = (v: number) => PAD.t + ih * (1 - v / max);
  const path = (vals: (number | null)[]) => {
    let d = "", pen = false;
    vals.forEach((v, i) => { if (v == null) { pen = false; return; } d += `${pen ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`; pen = true; });
    return d;
  };
  return (
    <figure className="chart" style={{ margin: 0 }} ref={ref as React.RefObject<HTMLElement>}>
      <p className="ctitle">{title}</p>
      {sub && <p className="csub">{sub}</p>}
      {series.length > 1 && (
        <div className="legend">{series.map((s) => <span key={s.name}><i className={s.dash ? "dash" : ""} style={{ background: s.colour }} />{s.name}</span>)}</div>
      )}
      <svg viewBox={`0 0 ${W} ${height}`} role="img" aria-label={title}
        onMouseMove={(e) => {
          const r = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
          const px = ((e.clientX - r.left) / r.width) * W;
          const i = Math.round(((px - PAD.l) / iw) * (labels.length - 1));
          setHover(i >= 0 && i < labels.length ? i : null);
        }}
        onMouseLeave={() => setHover(null)}>
        <Axis W={W} max={max} h={height} fmt={fmt} />
        {labels.map((l, i) => (W > 480 || i % 2 === 0) && <text key={i} x={x(i)} y={height - 8} textAnchor="middle" fontSize="11" fill="var(--muted)">{l}</text>)}
        {hover != null && <line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={PAD.t + ih} stroke="var(--muted)" strokeDasharray="2 3" />}
        {series.map((s) => (
          <g key={s.name}>
            <path d={path(s.values)} fill="none" stroke={s.dash ? "var(--muted)" : s.colour} strokeWidth="2" strokeDasharray={s.dash ? "5 4" : undefined} strokeLinejoin="round" strokeLinecap="round" />
            {s.values.map((v, i) => v != null && !s.dash && (
              <circle key={i} cx={x(i)} cy={y(v)} r={hover === i ? 5 : 4} fill={s.colour} stroke="var(--bg)" strokeWidth="2" />
            ))}
          </g>
        ))}
      </svg>
      {hover != null && (
        <div className="tip" style={{ left: `${(x(hover) / W) * 100}%`, top: `${(PAD.t / height) * 100}%` }}>
          {labels[hover]}: {series.map((s) => `${s.name} ${s.values[hover] == null ? "–" : fmt(s.values[hover]!)}`).join(" · ")}
        </div>
      )}
      <details><summary>Show as a table</summary>
        <table>
          <thead><tr><th />{series.map((s) => <th key={s.name}>{s.name}</th>)}</tr></thead>
          <tbody>{labels.map((l, i) => <tr key={i}><th>{l}</th>{series.map((s) => <td key={s.name}>{s.values[i] == null ? "–" : fmt(s.values[i]!)}</td>)}</tr>)}</tbody>
        </table>
      </details>
    </figure>
  );
}

/** Tiny step line for 1–10 scores (wheel history). */
export function Spark({ values, colour }: { values: number[]; colour: string }) {
  const w = 120, h = 34;
  if (!values.length) return null;
  const x = (i: number) => (values.length === 1 ? w / 2 : 4 + ((w - 8) * i) / (values.length - 1));
  const y = (v: number) => 4 + (h - 8) * (1 - (v - 1) / 9);
  return (
    <svg viewBox={`0 0 ${w} ${h}`} width="100%" height={h} aria-hidden="true">
      <polyline points={values.map((v, i) => `${x(i)},${y(v)}`).join(" ")} fill="none" stroke={colour} strokeWidth="2" strokeLinejoin="round" />
      <circle cx={x(values.length - 1)} cy={y(values[values.length - 1])} r="3.5" fill={colour} />
    </svg>
  );
}
