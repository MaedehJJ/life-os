"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

export type WheelArea = { key: string; name: string; short: string | null; colour: string; now: number; to: number; push: boolean };

/** The nine-petal flower: filled petal = today's score, dashed = target. Ported from the reference. */
export default function Wheel({ areas, year }: { areas: WheelArea[]; year: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ W: number; H: number } | null>(null);
  const router = useRouter();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ W: el.clientWidth, H: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  let body: React.ReactNode = null;
  if (size && size.W && size.H) {
    const { W, H } = size;
    const small = W < 520, cx = W / 2, cy = H / 2, R = Math.min(W, H) / 2 - (small ? 64 : 72), r0 = R * 0.15;
    const rad = (v: number) => r0 + ((R - r0) * v) / 10;
    const pol = (a: number, r: number) => [+(cx + Math.cos(a) * r).toFixed(1), +(cy + Math.sin(a) * r).toFixed(1)];
    const petal = (a: number, r: number) => {
      const t = pol(a, r), c1 = pol(a - 0.36, r * 0.74), c2 = pol(a + 0.36, r * 0.74);
      return `M${cx},${cy} Q${c1} ${t} Q${c2} ${cx},${cy}Z`;
    };
    body = (
      <>
        <circle cx={cx} cy={cy} r={rad(10)} fill="none" stroke="var(--line)" />
        <circle cx={cx} cy={cy} r={rad(5)} fill="none" stroke="var(--line)" strokeDasharray="2 5" />
        {areas.map((a, i) => {
          const ang = -Math.PI / 2 + (i * 2 * Math.PI) / areas.length;
          const [lx, ly] = pol(ang, R + (small ? 12 : 20)), c = Math.cos(ang), s = Math.sin(ang);
          const anchor = c > 0.3 ? "start" : c < -0.3 ? "end" : "middle", dy = s < -0.6 ? -12 : s > 0.6 ? 14 : 0;
          const open = () => router.push(`/area/${a.key}`);
          return (
            <g key={a.key} className="petal" tabIndex={0} role="link" aria-label={`${a.name}: ${a.now} now, ${a.to} target`}
              onClick={open} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } }}>
              <path className="now" d={petal(ang, rad(a.now))} fill={a.colour} opacity={a.push ? 0.95 : 0.6} />
              <path className="tip" d={petal(ang, rad(a.to))} fill={a.colour} fillOpacity={0.08} stroke={a.colour} strokeWidth={1.6} strokeDasharray="5 4" />
              <text x={lx} y={ly + dy} textAnchor={anchor} fontSize={small ? 12 : 14} fontWeight={700} fill="var(--ink)">{a.short || a.name}</text>
              <text x={lx} y={ly + dy + (small ? 15 : 18)} textAnchor={anchor} fontSize={small ? 12 : 13} fill="var(--muted)">{a.now} → {a.to}</text>
            </g>
          );
        })}
        <circle cx={cx} cy={cy} r={r0} fill="var(--bg)" stroke="var(--line)" />
        <text x={cx} y={cy + 6} textAnchor="middle" fontFamily="var(--serif)" fontSize={small ? 15 : 19} fontWeight={600} fill="var(--ink)">{year}</text>
      </>
    );
  }
  return (
    <div className="fig" ref={ref}>
      <svg role="img" aria-label={`Wheel of life: today's score and the ${year} target for ${areas.length} areas`}>{body}</svg>
    </div>
  );
}
