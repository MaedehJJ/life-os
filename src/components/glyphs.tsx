/** Small line icons. stroke=currentColor so they inherit colour. */
const P = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;

export const Glyph = ({ name }: { name: string }) => {
  switch (name) {
    case "today": return <svg viewBox="0 0 24 24" {...P}><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4" /></svg>;
    case "week": return <svg viewBox="0 0 24 24" {...P}><rect x="3" y="5" width="18" height="15" rx="3" /><path d="M7 10v6M11 10v6M15 10v6M19 10v6" /></svg>;
    case "month": return <svg viewBox="0 0 24 24" {...P}><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M3 10h18M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2" /></svg>;
    case "year": return <svg viewBox="0 0 24 24" {...P}><circle cx="12" cy="12" r="2.2" /><ellipse cx="12" cy="6" rx="2.6" ry="3.6" /><ellipse cx="12" cy="18" rx="2.6" ry="3.6" /><ellipse cx="6" cy="12" rx="3.6" ry="2.6" /><ellipse cx="18" cy="12" rx="3.6" ry="2.6" /></svg>;
    case "more": return <svg viewBox="0 0 24 24" {...P}><circle cx="5" cy="12" r="1.5" /><circle cx="12" cy="12" r="1.5" /><circle cx="19" cy="12" r="1.5" /></svg>;
    case "health": return <svg viewBox="0 0 24 24" {...P}><path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z" /><path d="M7 11.5h2.5l1.5-3 2 5 1.5-2H17" /></svg>;
    case "camera": return <svg viewBox="0 0 24 24" {...P}><path d="M4 8h3l2-3h6l2 3h3a1 1 0 011 1v10a1 1 0 01-1 1H4a1 1 0 01-1-1V9a1 1 0 011-1z" /><circle cx="12" cy="13.5" r="3.5" /></svg>;
    case "scale": return <svg viewBox="0 0 24 24" {...P}><rect x="3" y="4" width="18" height="16" rx="4" /><path d="M9 9.5a4 4 0 016 0M12 9.5l1.2-1.6" /></svg>;
    case "stretch": return <svg viewBox="0 0 24 24" {...P}><circle cx="12" cy="4.5" r="2" /><path d="M5 9l7 1 7-1M12 10v5l-3 6M12 15l3 6" /></svg>;
    case "plus": return <svg viewBox="0 0 24 24" {...P}><path d="M12 5v14M5 12h14" /></svg>;
    case "gym": return <svg viewBox="0 0 24 24" {...P}><path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12" /></svg>;
    case "run": return <svg viewBox="0 0 24 24" {...P}><circle cx="15" cy="4.5" r="2" /><path d="M7 21l3-6 3 2v4M13 17l-1-6 4 2 3-1M12 11l-3-1-3 3" /></svg>;
    case "roadmap": return <svg viewBox="0 0 24 24" {...P}><path d="M4 19V5a2 2 0 012-2h12v14H6a2 2 0 00-2 2zm0 0a2 2 0 002 2h12" /><path d="M9 8h5" /></svg>;
    case "curiosity": return <svg viewBox="0 0 24 24" {...P}><path d="M9 18h6M10 21h4M12 3a6 6 0 00-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0012 3z" /></svg>;
    case "creative": return <svg viewBox="0 0 24 24" {...P}><rect x="3" y="6" width="13" height="12" rx="2" /><path d="M16 10l5-3v10l-5-3" /></svg>;
    case "datenight": return <svg viewBox="0 0 24 24" {...P}><path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z" /></svg>;
    case "money": return <svg viewBox="0 0 24 24" {...P}><ellipse cx="12" cy="6" rx="7" ry="2.6" /><path d="M5 6v4c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6V6M5 10v4c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6v-4M5 14v4c0 1.4 3.1 2.6 7 2.6s7-1.2 7-2.6v-4" /></svg>;
    case "dutch": return <svg viewBox="0 0 24 24" {...P}><path d="M4 5h11a2 2 0 012 2v6a2 2 0 01-2 2H9l-4 3v-3H4a2 2 0 01-2-2V7a2 2 0 012-2z" /><path d="M19 9h1a2 2 0 012 2v6a2 2 0 01-2 2h-1v2l-3-2h-4" /></svg>;
    case "duolingo": return <svg viewBox="0 0 24 24" {...P}><path d="M12 22c4 0 7-2.7 7-6.5 0-3.3-2.2-5.4-3.6-7.6-.5 1.6-1.4 2.6-2.4 3.1C13.4 7.6 12 4.6 9.5 2c.3 3.6-4.5 6.6-4.5 13.5C5 19.3 8 22 12 22z" /></svg>;
    default: return <svg viewBox="0 0 24 24" {...P}><circle cx="12" cy="12" r="5" /></svg>;
  }
};

export const Mark = ({ size = 40 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
    <rect width="64" height="64" rx="16" fill="#2d3a22" />
    {["#d9583b", "#e3a72f", "#6f8f3a", "#3e6b4f", "#2f7a72", "#d17a8c", "#8e7bb5", "#4f8dbf", "#a8744f"].map((c, i) => {
      const a = -Math.PI / 2 + (i * 2 * Math.PI) / 9, r = [20, 18, 17, 22, 19, 22, 18, 17, 20][i];
      const p = (ang: number, rr: number) => `${(32 + Math.cos(ang) * rr).toFixed(1)},${(32 + Math.sin(ang) * rr).toFixed(1)}`;
      return <path key={c} d={`M32,32 Q${p(a - 0.36, r * 0.74)} ${p(a, r)} Q${p(a + 0.36, r * 0.74)} 32,32Z`} fill={c} />;
    })}
    <circle cx="32" cy="32" r="4" fill="#eef2e3" />
  </svg>
);
