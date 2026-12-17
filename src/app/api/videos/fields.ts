import { isISODate, str } from "@/lib/api";
import { VIDEO_KINDS, VIDEO_STAGES, type VideoStage } from "@/lib/youtube-plan";

/** Validated video fields from a request body. Undefined = not sent. Stage is handled separately (it logs). */
export function videoFields(b: Record<string, unknown>) {
  const out: { title?: string; kind?: string | null; note?: string | null; url?: string | null } = {};
  if (b.title !== undefined) { const v = str(b.title, 120); if (v) out.title = v; }
  if (b.kind !== undefined) out.kind = typeof b.kind === "string" && b.kind in VIDEO_KINDS ? b.kind : null;
  if (b.note !== undefined) out.note = str(b.note, 2000) || null;
  if (b.url !== undefined) {
    const v = str(b.url, 300);
    out.url = v && /^https:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//.test(v) ? v : null;
  }
  return out;
}
export const stageOf = (v: unknown): VideoStage | null =>
  typeof v === "string" && (VIDEO_STAGES as readonly string[]).includes(v) ? (v as VideoStage) : null;
export const dayOf = (v: unknown) => (isISODate(v) ? v : null);
