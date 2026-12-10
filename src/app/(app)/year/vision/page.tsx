import { getMe } from "@/lib/me";
import { PLAN_YEAR } from "@/lib/config";
import VisionForm from "./VisionForm";

export default async function VisionPage() {
  const me = (await getMe())!;
  const v = me.vision;
  return (
    <main>
      <section className="page-hero"><div className="wrap"><p className="eyebrow">Year view</p><h1>Vision letter</h1><p>Written from December {PLAN_YEAR}, looking back. Blank lines separate paragraphs.</p></div></section>
      <section className="band"><div className="plain">
        <VisionForm initial={{
          title: v?.title ?? `My ${PLAN_YEAR}`, letter: (v?.letter ?? []).join("\n\n"), sign: v?.sign ?? me.name,
          stats: (v?.stats ?? []).map(([a, b]) => `${a} | ${b}`).join("\n"), note: v?.note ?? "",
        }} />
      </div></section>
    </main>
  );
}
