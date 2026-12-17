import "server-only";
import { and, asc, between, eq, sql } from "drizzle-orm";
import { db, schema as s } from "@/db";
import type { User, Video } from "@/db/schema";
import { goalByKey } from "./data";
import { todayISO } from "./dates";
import { createLog } from "./logs";
import { YT_STAGES, YT_START, currentYtStage, type VideoStage, type YtStage } from "./youtube-plan";

export type YtStageView = YtStage & { status: "done" | "current" | "next"; late: boolean; doneKeys: string[] };

/** Roadmap stages with ticks, the video pipeline, and published-vs-plan for the year. */
export async function getYouTube(me: User) {
  const today = todayISO(me.timezone);
  const done = new Set(me.settings?.youtubeDone ?? []);
  const cur = currentYtStage(done);
  let seenCurrent = false;
  const month = today.slice(0, 7);
  const stages: YtStageView[] = YT_STAGES.map((st) => {
    const isCurrent = cur?.key === st.key;
    if (isCurrent) seenCurrent = true;
    const status = !seenCurrent ? "done" : isCurrent ? "current" : "next";
    return {
      ...st, status, late: status !== "done" && month > st.by,
      doneKeys: [...st.steps.map((x) => x.key), st.ship.key].filter((k) => done.has(k)),
    };
  });

  // The plan year: 2027 until it's over (the plan's months live in month_plan).
  const year = Math.max(Number(today.slice(0, 4)), Number(YT_START.slice(0, 4)));
  const [vids, goal, plans] = await Promise.all([
    db.select().from(s.videos).where(eq(s.videos.userId, me.id)).orderBy(asc(s.videos.stageAt), asc(s.videos.id)),
    goalByKey(me, "video"),
    db.select({ month: s.monthPlans.month, target: s.monthPlans.videoTarget }).from(s.monthPlans)
      .where(and(eq(s.monthPlans.householdId, me.householdId), eq(s.monthPlans.year, year))),
  ]);
  // Published this year = logs on the `video` goal, the same number the Month checklist counts.
  const [{ n: published }] = goal ? await db.select({ n: sql<number>`count(*)::int` }).from(s.logs)
    .where(and(eq(s.logs.goalId, goal.id), between(s.logs.day, `${year}-01-01`, `${year}-12-31`))) : [{ n: 0 }];
  const nowMonth = today.startsWith(String(year)) ? Number(today.slice(5, 7)) : 0;
  const planByNow = plans.filter((p) => p.month <= nowMonth).reduce((a, p) => a + p.target, 0);
  const planYear = plans.reduce((a, p) => a + p.target, 0) || goal?.targetMin || 12;

  // Entry numbers in publishing order.
  const entry = new Map(vids.filter((v) => v.stage === "published")
    .sort((a, b) => (a.publishedOn ?? "").localeCompare(b.publishedOn ?? "") || a.id - b.id)
    .map((v, i) => [v.id, i + 1]));

  return {
    stages, current: stages.find((x) => x.status === "current") ?? null, today, year,
    videos: vids.map((v) => ({ ...v, entry: entry.get(v.id) ?? null })),
    published, planByNow, planYear, hasGoal: !!goal,
  };
}
export type VideoView = Awaited<ReturnType<typeof getYouTube>>["videos"][number];

/**
 * Move a video to a stage. Into "published": log 1 on the `video` goal (if she has one) and remember the log.
 * Out of "published": delete that log, so the Month checklist and year goal never double-count.
 */
export async function setVideoStage(me: User, v: Video, stage: VideoStage, publishedOn?: string | null) {
  const patch: Partial<Video> = { stage, stageAt: new Date() };
  if (stage === "published" && v.stage !== "published") {
    const day = publishedOn ?? todayISO(me.timezone);
    patch.publishedOn = day;
    const r = await createLog(me, { goalKey: "video", day, meta: { videoId: v.id }, clientId: `video-${v.id}-${Date.now()}` });
    if ("log" in r && r.log) patch.logId = r.log.id;
  } else if (stage !== "published" && v.stage === "published") {
    if (v.logId) await db.delete(s.logs).where(and(eq(s.logs.id, v.logId), eq(s.logs.userId, me.id)));
    patch.logId = null; patch.publishedOn = null;
  } else if (stage === "published" && publishedOn && publishedOn !== v.publishedOn) {
    // Changing the publish date moves the log to that month too.
    patch.publishedOn = publishedOn;
    if (v.logId) await db.update(s.logs).set({ day: publishedOn }).where(and(eq(s.logs.id, v.logId), eq(s.logs.userId, me.id)));
  }
  const [row] = await db.update(s.videos).set(patch).where(and(eq(s.videos.id, v.id), eq(s.videos.userId, me.id))).returning();
  return row;
}

export async function deleteVideo(me: User, v: Video) {
  if (v.logId) await db.delete(s.logs).where(and(eq(s.logs.id, v.logId), eq(s.logs.userId, me.id)));
  await db.delete(s.videos).where(and(eq(s.videos.id, v.id), eq(s.videos.userId, me.id)));
}
