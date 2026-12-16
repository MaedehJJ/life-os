/**
 * A run's GPS route over OpenStreetMap tiles (no map library, no API key). Fits the route into W×H at the
 * highest zoom that holds it, draws the tiles that cover the box and the route as an SVG line on top.
 */
const W = 340, H = 220, T = 256;

const px = (lat: number, lng: number, z: number) => {
  const n = T * 2 ** z, r = (lat * Math.PI) / 180;
  return [((lng + 180) / 360) * n, ((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n] as const;
};

export default function RouteMap({ track, label }: { track: [number, number, number][]; label: string }) {
  if (track.length < 2) return null;
  const lats = track.map((p) => p[0]), lngs = track.map((p) => p[1]);
  const [n, sLat, e, w] = [Math.max(...lats), Math.min(...lats), Math.max(...lngs), Math.min(...lngs)];
  let z = 17;
  for (; z > 10; z--) {
    const [x1, y1] = px(n, w, z), [x2, y2] = px(sLat, e, z);
    if (x2 - x1 <= W - 40 && y2 - y1 <= H - 40) break;
  }
  const [cx, cy] = px((n + sLat) / 2, (e + w) / 2, z);
  const ox = cx - W / 2, oy = cy - H / 2;
  const tiles: { x: number; y: number }[] = [];
  for (let tx = Math.floor(ox / T); tx <= Math.floor((ox + W) / T); tx++)
    for (let ty = Math.floor(oy / T); ty <= Math.floor((oy + H) / T); ty++) tiles.push({ x: tx, y: ty });
  const pts = track.map(([la, ln]) => { const [x, y] = px(la, ln, z); return [x - ox, y - oy] as const; });
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join("");
  return (
    <figure className="routemap" style={{ width: W, height: H }} aria-label={label}>
      {tiles.map((t) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={`${t.x}-${t.y}`} alt="" className="tile" loading="lazy" width={T} height={T} src={`https://tile.openstreetmap.org/${z}/${t.x}/${t.y}.png`}
          style={{ left: t.x * T - ox, top: t.y * T - oy }} />
      ))}
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`}>
        <path d={d} fill="none" stroke="#fff" strokeWidth="7" strokeLinejoin="round" strokeLinecap="round" opacity=".85" />
        <path d={d} fill="none" stroke="#d9583b" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={pts[0][0]} cy={pts[0][1]} r="6" fill="#2d3a22" stroke="#fff" strokeWidth="2" />
        <circle cx={pts.at(-1)![0]} cy={pts.at(-1)![1]} r="6" fill="#e3a72f" stroke="#fff" strokeWidth="2" />
      </svg>
      <figcaption>© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors</figcaption>
    </figure>
  );
}
