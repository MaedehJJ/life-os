import Link from "next/link";
import { getMe } from "@/lib/me";
import { getYear } from "@/lib/data";
import { PLAN_YEAR } from "@/lib/config";
import { MONTH_NAMES } from "@/lib/dates";
import Wheel from "@/components/Wheel";
import { getRoadmap } from "@/lib/roadmap";
import Seasons from "@/components/Seasons";

export const dynamic = "force-dynamic";

export default async function YearPage() {
  const me = (await getMe())!;
  const [{ areas, seasons, items, trips }, { current: sprint }] = await Promise.all([getYear(me, PLAN_YEAR), getRoadmap(me)]);
  const v = me.vision;

  return (
    <main>
      <section className="band hero">
        <div className="wrap">
          <div>
            <h1>{v?.title ?? `My ${PLAN_YEAR}`}</h1>
            <div className="letter" style={{ marginTop: 22 }}>
              {v ? (
                <>
                  {v.letter.map((p, i) => <p key={i}>{p}</p>)}
                  <p className="sign">{v.sign}</p>
                </>
              ) : (
                <>
                  <p>Your vision letter isn&apos;t written yet.</p>
                  <p>It comes out of your wheel-of-life session in December: where you are in each area today, where you want to be, and what a year from now looks like.</p>
                </>
              )}
            </div>
            <div className="navrow" style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
              <Link className="back" style={{ marginBottom: 0 }} href="/year/vision">{v ? "Edit the letter" : "Write the letter"}</Link>
              <Link className="back" style={{ marginBottom: 0 }} href="/areas/new">+ Add an area</Link>
            </div>
          </div>
          {v && (
            <div>
              <div className="stats">{v.stats.map(([b, s]) => <div className="stat" key={s}><b>{b}</b><span>{s}</span></div>)}</div>
              {v.note && <p className="note">{v.note}</p>}
              {sprint && (
                <Link href="/roadmap/ai" className="stat" style={{ display: "block", marginTop: 14, borderRadius: 14, textDecoration: "none", background: "rgba(255,255,255,.08)" }}>
                  <span>Roadmap · sprint {sprint.seq}{sprint.forecastEnd ? ` · ends ~${sprint.forecastEnd.slice(0, 7)}` : ""}</span>
                  <b style={{ fontSize: 22, whiteSpace: "normal" }}>{sprint.title}</b>
                </Link>
              )}
            </div>
          )}
        </div>
      </section>

      {areas.length > 0 ? (
        <>
          <section className="band wheelband" aria-labelledby="wh">
            <div className="wrap">
              <Wheel year={PLAN_YEAR} areas={areas.map((a) => ({ key: a.key, name: a.name, short: a.shortName, colour: a.colour, now: a.scoreNow, to: a.scoreTarget, push: a.role === "push" }))} />
              <div>
                <h2 id="wh">Where I am, where I&apos;m going</h2>
                <p className="lede">The filled petal is today, the dashed one is December {PLAN_YEAR}. Open an area to see its plan.</p>
                <ul className="rows">
                  {areas.map((a) => (
                    <li key={a.key}>
                      <Link href={`/area/${a.key}`}>
                        <span className="dot" style={{ background: a.colour }} />
                        <span className="nm">{a.shortName || a.name}{a.role === "push" && <span className="tag">Push</span>}</span>
                        <span className="meter" aria-hidden="true"><i style={{ width: `${a.scoreNow * 10}%`, background: a.colour }} /><u style={{ left: `calc(${a.scoreTarget * 10}% - 1px)` }} /></span>
                        <span className="sc">{a.scoreNow} → {a.scoreTarget}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          <section className="band seasons" aria-labelledby="sh">
            <div className="wrap">
              <h2 id="sh">The year, season by season</h2>
              <Seasons
                areas={areas.map((a) => ({ id: a.id, key: a.key, name: a.name, short: a.shortName, colour: a.colour }))}
                seasons={seasons.map((s) => ({ quarter: s.quarter, name: s.name, theme: s.theme, months: s.months, colour: s.colour }))}
                items={items.map((i) => ({ id: i.id, quarter: i.quarter, areaId: i.areaId, title: i.title, gate: i.gate, done: i.done }))}
              />
              {trips.length > 0 && (
                <>
                  <h3 style={{ marginTop: 36, fontSize: 24 }}>Trips</h3>
                  <div className="trips">
                    {trips.map((t) => (
                      <div className="trip" key={t.id}>
                        <small>{MONTH_NAMES[t.month - 1]}</small>
                        <b>{t.country ?? t.title}</b>
                        <span>{t.title}{t.estCost ? ` · ~€${t.estCost.toLocaleString("en-US")}` : ""}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </section>
        </>
      ) : (
        <section className="band">
          <div className="wrap">
            <h2>Your wheel is empty</h2>
            <p className="lede">Areas, scores and goals appear here after the wheel-of-life session. Shared trips and savings are already on the Month tab.</p>
          </div>
        </section>
      )}
    </main>
  );
}
