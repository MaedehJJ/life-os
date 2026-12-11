import Link from "next/link";
import { notFound } from "next/navigation";
import { getMe } from "@/lib/me";
import { getArea } from "@/lib/data";
import { PLAN_YEAR } from "@/lib/config";
import AreaGoals from "@/components/AreaGoals";
import ResourceList from "@/components/ResourceList";
import { DUTCH_TOPICS, RESOURCES } from "@/lib/resources";

export const dynamic = "force-dynamic";

export default async function AreaPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const me = (await getMe())!;
  const d = await getArea(me, key, PLAN_YEAR);
  if (!d) notFound();
  const { area: a, habits, seasons, items, prev, next, goals, sprint } = d;
  const art = a.scoreTarget === 8 ? "an" : "a";
  const when = seasons
    .map((s) => ({ s, its: items.filter((x) => x.quarter === s.quarter) }))
    .filter((x) => x.its.length);

  return (
    <main>
      <section className="dhead" style={{ background: a.colour }}>
        <div className="wrap">
          <div className="spread" style={{ alignItems: "flex-start" }}>
            <Link className="back" href="/year">← Back to the wheel</Link>
            <Link className="back" href={`/area/${a.key}/edit`}>Edit or re-score</Link>
          </div>
          {a.key === "dutch" && <Link className="back" href="/roadmap/dutch" style={{ marginTop: 10 }}>Dutch roadmap: 12 stages to A2 →</Link>}
          <div className="dtop">
            <div>
              <h1>{a.name}</h1>
              <p className="looks">What {art} {a.scoreTarget} looks like: {a.looksLike}</p>
            </div>
            <div className="big">{a.scoreNow} → {a.scoreTarget}<small>{a.roleLabel}</small></div>
          </div>
        </div>
      </section>
      <section className="band dbody">
        <div className="wrap">
          <div>
            <h3>The goal</h3><p>{a.goal}</p>
            <h3>{PLAN_YEAR} targets</h3>
            <ul className="tg">{a.targets.map((t) => <li key={t}>{t}</li>)}</ul>
            {a.niceToHave.length > 0 && (<><h3>Nice to have</h3><ul className="tg">{a.niceToHave.map((t) => <li key={t}>{t}</li>)}</ul></>)}
            <h3>Done when</h3><p>{a.doneWhen}</p>
            {a.key === "dutch" && (
              <div className="panel dutchres" style={{ marginTop: 18 }}>
                <h3 style={{ margin: 0 }}>Learn from</h3>
                <p className="small muted" style={{ margin: "4px 0 0" }}>Three resources per part of the language. <Link href="/resources#dutch">All resources</Link></p>
                {DUTCH_TOPICS.map((t) => (
                  <div key={t.key}><h4>{t.label}</h4><ResourceList items={RESOURCES[t.key] ?? []} compact /></div>
                ))}
              </div>
            )}
          </div>
          <div>
            <h3>Habits that get me there</h3>
            <ul>{habits.map((h) => <li key={h.id}>{h.title}</li>)}</ul>
            <h3 style={{ marginTop: 24 }}>Goals, right now</h3>
            <AreaGoals goals={goals} colour={a.colour} />
            {sprint && (
              <div className="panel" style={{ marginTop: 18 }}>
                <p className="small muted" style={{ margin: 0, fontWeight: 700 }}>CURRENT SPRINT {sprint.seq}</p>
                <p style={{ margin: "2px 0 6px", fontWeight: 700 }}>{sprint.title}</p>
                <p className="small muted" style={{ margin: 0 }}>{sprint.forecastEnd ? `Forecast to finish around ${sprint.forecastEnd}` : ""} · <Link href="/roadmap/ai">Open roadmap</Link></p>
              </div>
            )}
          </div>
          <div>
            <h3>Through the year</h3>
            <ul className="when">
              {when.length ? when.map(({ s, its }) => (
                <li key={s.quarter}><b>{s.name}</b><span>{its.map((x, i) => <span key={x.id}>{i > 0 && <br />}{x.title}</span>)}</span></li>
              )) : <li><b>All year</b><span>The habits carry this area; nothing extra to schedule.</span></li>}
            </ul>
          </div>
        </div>
        <div className="wrap pn">
          <Link href={`/area/${prev.key}`}>← {prev.shortName || prev.name}</Link>
          <Link href={`/area/${next.key}`}>{next.shortName || next.name} →</Link>
        </div>
      </section>
    </main>
  );
}
