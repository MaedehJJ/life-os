import Link from "next/link";
import { getMe } from "@/lib/me";
import { getRoadmap, ROADMAP_START } from "@/lib/roadmap";
import { getDutchRoadmap } from "@/lib/dutch-roadmap";
import { getYouTube } from "@/lib/youtube";
import { DUTCH_START } from "@/lib/dutch-plan";
import { ORDER, TOPICS, TOPIC_IDS, currentStep } from "@/lib/money-learning";
import { todayISO } from "@/lib/dates";
import { Glyph } from "@/components/glyphs";
import c from "./hub.module.css";

export const dynamic = "force-dynamic";

const fmtMonth = (iso: string | null) =>
  iso ? new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`)) : "–";
const fmtDay = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${iso}T00:00:00Z`));

type Card = {
  href: string; eyebrow: string; title: string; colour: string; icon: string;
  pct: number; pctLabel: string; now: string; stats: { b: string; s: string }[];
};

function Ring({ pct }: { pct: number }) {
  const r = 26, C = 2 * Math.PI * r;
  return (
    <svg className={c.ring} viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r={r} className={c.track} />
      <circle cx="32" cy="32" r={r} className={c.fill} strokeDasharray={`${(C * pct) / 100} ${C}`} transform="rotate(-90 32 32)" />
    </svg>
  );
}

export default async function RoadmapsHub() {
  const me = (await getMe())!;
  const today = todayISO(me.timezone);
  const [ai, nl, yt] = await Promise.all([getRoadmap(me), getDutchRoadmap(me), getYouTube(me)]);

  // AI Engineering: hours done against the hours planned for active sprints.
  const aiPct = ai.totals?.planKnown ? Math.min(100, (ai.totals.done / ai.totals.planKnown) * 100) : 0;
  const aiDone = ai.sprints.filter((s) => s.status === "done").length;
  const aiActive = ai.sprints.filter((s) => !s.parked).length;

  // Dutch: topics and real-life tasks ticked across the 12 stages.
  const nlKeys = nl.stages.reduce((a, s) => a + s.steps.length + 1, 0);
  const nlTicked = nl.stages.reduce((a, s) => a + s.doneKeys.length, 0);
  const nlFinished = nl.stages.filter((s) => s.status === "done").length;
  const a1 = nl.a1End === "done" ? "Done ✓" : fmtMonth(nl.a1End);

  // Money: topics learned out of the whole map.
  const learned = new Set((me.settings?.moneyLearned ?? []).filter((id: string) => TOPIC_IDS.has(id)));
  const r1 = TOPICS.filter((t) => t.round === 1);
  const r1Done = r1.filter((t) => learned.has(t.id)).length;
  const step = currentStep(today);
  const nextId = (step >= 0 ? ORDER.slice(step) : ORDER).flatMap((o) => o.ids).find((id) => !learned.has(id)) ?? TOPICS.find((t) => !learned.has(t.id))?.id;
  const nextTopic = TOPICS.find((t) => t.id === nextId);

  const cards: Card[] = [
    {
      href: "/roadmap/ai", eyebrow: "Career · weekday mornings", title: "AI Engineering", colour: "#6f8f3a", icon: "roadmap",
      pct: aiPct, pctLabel: "of planned hours",
      now: ai.current
        ? `${today < ROADMAP_START ? `Starts ${fmtDay(ROADMAP_START)} with s` : "S"}print ${ai.current.seq}: ${ai.current.title}`
        : ai.sprints.length ? "Every sprint is done" : "No roadmap for this account yet",
      stats: [
        { b: `${aiDone} / ${aiActive}`, s: "sprints" },
        { b: fmtMonth(ai.current?.forecastEnd ?? null), s: "sprint ends" },
        { b: `${((ai.totals?.loggedMinutes ?? 0) / 60).toFixed(1)} h`, s: "logged" },
      ],
    },
    {
      href: "/roadmap/dutch", eyebrow: "Dutch · ~3 h a week", title: "Dutch to A2", colour: "#2f4f8f", icon: "dutch",
      pct: nlKeys ? (nlTicked / nlKeys) * 100 : 0, pctLabel: "of topics ticked",
      now: nl.current
        ? `${today < DUTCH_START ? `Starts ${fmtDay(DUTCH_START)} with s` : "S"}tage ${nl.current.n}: ${nl.current.title}`
        : "A2 reached",
      stats: [
        { b: `${nlFinished} / ${nl.stages.length}`, s: "stages" },
        { b: a1, s: "A1 forecast" },
        { b: `${(nl.totalMinutes / 60).toFixed(1)} h`, s: "logged" },
      ],
    },
    {
      href: "/roadmap/money", eyebrow: "Finances · two rounds", title: "Money", colour: "#2f7a72", icon: "money",
      pct: TOPIC_IDS.size ? (learned.size / TOPIC_IDS.size) * 100 : 0, pctLabel: "of topics learned",
      now: nextTopic ? `Next up: ${nextTopic.title}` : "Every topic learned",
      stats: [
        { b: `${r1Done} / ${r1.length}`, s: "round 1" },
        { b: `${learned.size} / ${TOPIC_IDS.size}`, s: "all topics" },
        { b: "Jun 2027", s: "round 1 ends" },
      ],
    },
    {
      href: "/roadmap/youtube", eyebrow: "Creativity · one video a month", title: "YouTube", colour: "#e3a72f", icon: "creative",
      pct: Math.min(100, (yt.published / yt.planYear) * 100), pctLabel: `of ${yt.planYear} videos`,
      now: yt.current ? `Stage ${yt.current.n}: ${yt.current.title}${yt.current.late ? " (running late)" : ""}` : "Every stage is done",
      stats: [
        yt.planByNow ? { b: `${yt.published} / ${yt.planByNow}`, s: "published / plan" } : { b: "31 Mar", s: "Postcard 01 due" },
        { b: `${yt.videos.filter((v) => v.stage !== "idea" && v.stage !== "published").length}`, s: "in progress" },
        { b: `${yt.videos.filter((v) => v.stage === "idea").length}`, s: "ideas" },
      ],
    },
  ];

  return (
    <main>
      <section className="page-hero">
        <div className="wrap">
          <p className="eyebrow">Roadmaps</p>
          <h1>What you&apos;re learning</h1>
          <p>Four separate tracks, each with its own pace and forecast. Nothing in one moves the others.</p>
        </div>
      </section>
      <section className="sec" style={{ paddingBottom: 40 }}>
        <div className={`wrap ${c.grid}`}>
          {cards.map((k) => (
            <Link key={k.href} href={k.href} className={c.card} style={{ ["--c" as string]: k.colour }}>
              <div className={c.top}>
                <div className={c.ringwrap}>
                  <Ring pct={k.pct} />
                  <span className={c.icon}><Glyph name={k.icon} /></span>
                </div>
                <div className={c.head}>
                  <span className={c.eyebrow}>{k.eyebrow}</span>
                  <b className={c.title}>{k.title}</b>
                  <span className={c.pct}>{Math.round(k.pct)}% {k.pctLabel}</span>
                </div>
              </div>
              <div className={c.body}>
                <p className={c.now}>{k.now}</p>
                <div className={c.stats}>
                  {k.stats.map((s) => <div key={s.s}><b>{s.b}</b><span>{s.s}</span></div>)}
                </div>
                <span className={c.open}>Open roadmap <span aria-hidden="true">→</span></span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
