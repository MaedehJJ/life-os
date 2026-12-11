import Link from "next/link";
import { getMe } from "@/lib/me";
import { getGoalsAdmin } from "@/lib/data";
import GoalsClient from "./GoalsClient";

export const dynamic = "force-dynamic";

export default async function GoalsPage() {
  const me = (await getMe())!;
  const { areas, goals, partnerShared, partner } = await getGoalsAdmin(me);
  return (
    <main>
      <section className="page-hero">
        <div className="wrap">
          <p className="eyebrow">Goals are data</p>
          <h1>Areas and goals</h1>
          <p>Every goal has an area, a type, a period and a target. Logs fill them in automatically. Goals marked “on Today” get a quick-log tile.</p>
          <div className="navrow"><Link href="/areas/new">+ New area</Link></div>
        </div>
      </section>
      <section className="sec" style={{ paddingBottom: 40 }}>
        <div className="wrap">
          <GoalsClient
            areas={areas.map((a) => ({ id: a.id, key: a.key, name: a.name, colour: a.colour }))}
            goals={goals.map((g) => ({
              id: g.id, areaId: g.areaId, key: g.key, title: g.title, type: g.type, period: g.period, targetMin: g.targetMin,
              targetMax: g.targetMax, unit: g.unit, dueDate: g.dueDate, niceToHave: g.niceToHave, active: g.active,
              logKind: g.logKind ?? null, tapValue: g.tapValue, shared: g.shared,
            }))}
            partner={partner}
            partnerShared={partnerShared}
          />
        </div>
      </section>
    </main>
  );
}
