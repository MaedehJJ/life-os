import { notFound } from "next/navigation";
import { getMe } from "@/lib/me";
import { getArea } from "@/lib/data";
import { PLAN_YEAR } from "@/lib/config";
import AreaForm from "@/components/AreaForm";

export const dynamic = "force-dynamic";

export default async function EditArea({ params }: { params: Promise<{ key: string }> }) {
  const me = (await getMe())!;
  const d = await getArea(me, (await params).key, PLAN_YEAR);
  if (!d) notFound();
  const a = d.area;
  return (
    <main>
      <section className="dhead" style={{ background: a.colour }}><div className="wrap"><h1>Edit {a.name}</h1></div></section>
      <section className="band"><div className="plain">
        <AreaForm initial={{
          id: a.id, key: a.key, name: a.name, shortName: a.shortName ?? "", colour: a.colour, role: a.role, roleLabel: a.roleLabel,
          scoreNow: a.scoreNow, scoreTarget: a.scoreTarget, looksLike: a.looksLike, goal: a.goal, doneWhen: a.doneWhen,
          targets: a.targets, niceToHave: a.niceToHave, habits: d.habits.map((h) => h.title),
        }} />
      </div></section>
    </main>
  );
}
