import Link from "next/link";
import { notFound } from "next/navigation";
import { getMe } from "@/lib/me";
import { getArea } from "@/lib/data";
import { PLAN_YEAR } from "@/lib/config";

export const dynamic = "force-dynamic";

export default async function AreaPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const me = (await getMe())!;
  const d = await getArea(me, key, PLAN_YEAR);
  if (!d) notFound();
  const { area: a, habits, seasons, items, prev, next } = d;
  const art = a.scoreTarget === 8 ? "an" : "a";
  const when = seasons
    .map((s) => ({ s, its: items.filter((x) => x.quarter === s.quarter) }))
    .filter((x) => x.its.length);

  return (
    <main>
      <section className="dhead" style={{ background: a.colour }}>
        <div className="wrap">
          <Link className="back" href="/year">← Back to the wheel</Link>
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
          </div>
          <div>
            <h3>Habits that get me there</h3>
            <ul>{habits.map((h) => <li key={h.id}>{h.title}</li>)}</ul>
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
