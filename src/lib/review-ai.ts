import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import type { User } from "@/db/schema";
import { buildExport } from "./export";
import { addDays, todayISO } from "./dates";

export const aiReady = () => !!process.env.ANTHROPIC_API_KEY;

const Draft = z.object({
  headline: z.string().describe("2-3 sentences: the honest state of the quarter, with the key numbers"),
  lesson: z.string().describe("Answer to: reread the 2026 lesson, what does it say about this quarter?"),
  joy: z.string().describe("One small, concrete joy for the coming season, under 200 characters"),
  adjust: z.string().describe("What to adjust in the plan: 2-5 short points, each tied to evidence"),
  notes: z.string().describe("Per-area evidence: one line per area with the numbers behind it"),
  areas: z.array(z.object({
    key: z.string(),
    score: z.number().describe("Suggested whole-number score 1-10 for the area as it is today"),
    why: z.string().describe("One sentence of evidence for the score"),
  })),
});
export type ReviewDraft = z.infer<typeof Draft>;
export { SYSTEM as REVIEW_RULES };

const SYSTEM = `You draft the quarterly review for Life OS, a personal life dashboard built around a Wheel of Life plan.
The person will read, edit and save your draft, so write in their voice ("I"), plainly, in short sentences.

Rules:
- Be realistic but encouraging: name what slipped plainly, with numbers, and give real credit for what held. No empty praise, no guilt.
- Every claim rests on the data you're given: cite actual numbers against targets (e.g. "gym 17 of 24-36 sessions").
- Never invent goals, targets or numbers. You may suggest changing a target, framed as a question or option, never as a new target.
- If the quarter has little data (it just started, or logging gaps), say so and don't over-interpret. A logging gap is not the same as not doing the thing; name the ambiguity.
- Suggested area scores: 1-10, compared with the last score in the history. Move a score only with evidence; keep it when evidence is thin.
- The "2026 lesson" is not stored in the data. Use the closing line of the vision letter as the lesson the plan is built on, and say that you did.
- The joy should be small and concrete, fit the coming season, and preferably come from the person's own items, trips or habits.
- No headings, no markdown, no emojis. Plain text; use line breaks and "- " for lists.`;

/** quarterDay = first day of the quarter being reviewed (YYYY-MM-01). */
export async function draftQuarterReview(me: User, quarterDay: string): Promise<ReviewDraft> {
  const year = Number(quarterDay.slice(0, 4));
  const qEnd = addDays(`${year}-${String(Number(quarterDay.slice(5, 7)) + 3).padStart(2, "0")}-01`.replace(`${year}-13`, `${year + 1}-01`), -1);
  const data = await buildExport(me, year);
  const prompt = [
    `Today is ${todayISO(me.timezone)}. Review the quarter ${quarterDay} to ${qEnd}.`,
    "",
    "<vision_letter>",
    JSON.stringify(me.vision ?? null),
    "</vision_letter>",
    "",
    `<life_os_export year="${year}">`,
    JSON.stringify(data),
    "</life_os_export>",
    "",
    "Draft the quarterly review. Use only area keys that appear in the export.",
  ].join("\n");

  const client = new Anthropic();
  const res = await client.beta.messages.parse({
    model: "claude-opus-5-5",
    max_tokens: 16000,
    betas: ["server-side-fallback-2026-07-01"],
    fallbacks: "default",
    output_config: { effort: "medium", format: betaZodOutputFormat(Draft) },
    system: SYSTEM,
    messages: [{ role: "user", content: prompt }],
  });
  if (res.stop_reason === "refusal") throw new Error("Claude declined to draft this review");
  if (res.stop_reason === "max_tokens") throw new Error("The draft was cut off; try again");
  const out = res.parsed_output;
  if (!out) throw new Error("Couldn't read Claude's draft");
  const keys = new Set(data.areas.map((a) => a.key));
  return { ...out, areas: out.areas.filter((a) => keys.has(a.key)).map((a) => ({ ...a, score: Math.min(10, Math.max(1, Math.round(a.score))) })) };
}
