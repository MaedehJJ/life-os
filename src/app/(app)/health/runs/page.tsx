import Link from "next/link";
import { getMe } from "@/lib/me";
import { recentTraining } from "@/lib/training";
import RouteMap from "@/components/RouteMap";

export const dynamic = "force-dynamic";

const dt = (iso: string) => new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));
const pace = (min: number | undefined, km: number) => (min && km >= 0.2 ? `${Math.floor(min / km)}:${String(Math.round(((min / km) % 1) * 60)).padStart(2, "0")} /km` : null);

export default async function RunsPage() {
  const me = (await getMe())!;
  const { runs } = await recentTraining(me, "2000-01-01");
  const total = Math.round(runs.reduce((a, r) => a + r.km, 0) * 10) / 10;
  const longest = Math.max(0, ...runs.map((r) => r.km));
  const continuous = Math.max(0, ...runs.filter((r) => /continuous/.test(r.meta.plan ?? "")).map((r) => Number(/^(\d+)/.exec(r.meta.plan ?? "")?.[1] ?? 0)));
  const best5k = runs.filter((r) => r.km >= 5 && r.meta.minutes).sort((a, b) => a.meta.minutes! / a.km - b.meta.minutes! / b.km)[0];
  const toward = Math.min(100, (longest / 5) * 100);

  return (
    <main>
      <section className="page-hero">
        <div className="wrap">
          <p className="eyebrow"><Link href="/health/train" style={{ color: "inherit" }}>← Training</Link></p>
          <h1>Runs</h1>
          <p>Every outdoor run, with the route when GPS was on. Distance counts toward the 5 km goal (non-stop by June, under 30 minutes by December).</p>
          <div className="tr-5k">
            <div className="hl-mtop"><b>Toward 5 km</b><span>longest run {longest ? `${longest} km` : "–"}{continuous ? ` · longest non-stop ${continuous} min` : ""}</span></div>
            <div className="hl-track"><i style={{ width: `${toward}%`, background: "var(--gold)" }} /></div>
          </div>
          <div className="kpis">
            <div className="kpi"><b>{runs.length}</b><span>runs</span></div>
            <div className="kpi"><b>{total} km</b><span>in total</span></div>
            <div className="kpi"><b>{continuous ? `${continuous} min` : "–"}</b><span>longest without walking</span></div>
            <div className="kpi"><b>{best5k ? `${best5k.meta.minutes} min` : "–"}</b><span>best 5 km (goal: under 30)</span></div>
          </div>
        </div>
      </section>
      <section className="tsec" style={{ paddingBottom: 40 }}>
        <div className="wrap runlist">
          {runs.length === 0 && <p className="empty">No runs yet. Start one from <Link href="/health/train/run">the run timer</Link>: with GPS on, the distance and route are saved here.</p>}
          {runs.map((r, i) => (
            <article key={r.id} className="card runcard">
              <header>
                <div><small>{dt(r.day)}{r.meta.week ? ` · week ${r.meta.week}` : ""}</small>
                  <b>{r.km ? `${r.km} km` : "Distance not recorded"}{r.meta.minutes ? ` · ${r.meta.minutes} min` : ""}</b>
                  <span>{[pace(r.meta.minutes, r.km), r.meta.plan, r.meta.effort ? `effort ${r.meta.effort}/10` : null, r.meta.pain ? `pain ${r.meta.pain}/10${r.meta.painWhere ? ` (${r.meta.painWhere})` : ""}` : null].filter(Boolean).join(" · ")}</span>
                </div>
              </header>
              {r.meta.notes && <p className="runnote">{r.meta.notes}</p>}
              {r.meta.track && r.meta.track.length > 1 && (i < 6
                ? <RouteMap track={r.meta.track} label={`Route of ${dt(r.day)}`} />
                : <details><summary>Show route</summary><RouteMap track={r.meta.track} label={`Route of ${dt(r.day)}`} /></details>)}
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
