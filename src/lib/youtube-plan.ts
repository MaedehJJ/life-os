/**
 * YouTube roadmap: from "no channel yet" to 6 published videos in 2027 (more only if time allows) (Creativity area). A lifestyle channel:
 * travels, daily life, what she's read, life updates, slow living, wandering around cities (her words, 17 Dec 2026);
 * Postcard 01 by 31 March, then about every two months, every trip becomes a video).
 * Static like the Dutch roadmap: ticks live in users.settings.youtubeDone, videos in the `video` table
 * (src/lib/youtube.ts). Each stage's `by` month comes from her plan (seed/plan-2027.json months[].x and video
 * targets), not from a pace forecast: making videos is project work, not study hours.
 */
export type YtStep = { key: string; label: string };
export type YtStage = {
  key: string; n: number; title: string; goal: string;
  /** The month (YYYY-MM) her plan has this stage finished by. */
  by: string;
  steps: YtStep[];
  /** The thing that closes the stage, like a sprint's project. */
  ship: { key: string; title: string; detail: string };
};

export const YT_START = "2027-01-04";

const st = (n: number, by: string, title: string, goal: string, steps: [string, string][], ship: [string, string]): YtStage => ({
  key: `y${n}`, n, by, title, goal,
  steps: steps.map(([k, label]) => ({ key: `y${n}-${k}`, label })),
  ship: { key: `y${n}-ship`, title: ship[0], detail: ship[1] },
});

export const YT_STAGES: YtStage[] = [
  st(1, "2027-01", "Set up the channel", "A channel page that's ready before the first video is.", [
    ["name", "Channel name and @handle (check they're free on Instagram too)"],
    ["format", "Decide the format: “Postcard 01 · place or topic” (channel: Postcards from Maya, @postcardsfrommaya; sign off with a “Love, Maya” card), a lifestyle channel (travel, daily life, books, slow living, city walks), roughly how long"],
    ["mix", "Write down the 4–6 kinds of video you'll rotate between, and five first ideas in the pipeline"],
    ["look", "Profile picture, banner and a two-line About"],
    ["defaults", "Upload defaults in YouTube Studio: description template, category, language"],
  ], ["The channel page is live", "Empty is fine. It just has to look like yours."]),
  st(2, "2027-02", "Learn to film", "Footage you want to edit: steady, well lit, with clean sound.", [
    ["course", "Videography course in the Sunday creative block (Q1)"],
    ["shots", "Shot sizes and the five-shot sequence (hands, face, wide, over the shoulder, unusual angle)"],
    ["camera", "Camera settings: frame rate, locked exposure and focus, 4K or 1080p"],
    ["sound", "Sound: a clip-on mic, and record 10 seconds of room tone"],
    ["light", "Light: window light indoors, golden hour outdoors"],
  ], ["Film a one-minute practice clip of an ordinary Saturday", "Not for the channel. It's the raw material for stage 3."]),
  st(3, "2027-02", "Learn to edit", "One editor you're fast in, and a cut that flows.", [
    ["editor", "Pick one editor and stay with it all year (DaVinci Resolve or CapCut)"],
    ["cuts", "Cutting: cut on action, J and L cuts, trim the dead air"],
    ["music", "Music without copyright claims (YouTube Audio Library or a licence)"],
    ["colour", "Basic colour: white balance, exposure, one look for the channel"],
    ["export", "Export settings for YouTube, saved as a preset"],
  ], ["Edit the practice clip end to end and export it", "Watch it on your phone, the way viewers will."]),
  st(4, "2027-03", "Postcard 01", "The first video online by 31 March, finished rather than perfect.", [
    ["outline", "Outline, not a script: the opening, three to five moments, the ending"],
    ["film", "Film it (planned for February)"],
    ["edit", "Edit it, first cut then one tidy pass"],
    ["package", "Title, thumbnail, description and chapters"],
  ], ["Publish Postcard 01", "Your plan: online by 31 March."]),
  st(5, "2027-06", "A steady rhythm", "A video every two months without starting from zero each time.", [
    ["template", "A template project: intro, title font, lower thirds, export preset"],
    ["thumb", "A thumbnail template you only change the photo and words on"],
    ["checklist", "A publish checklist (title, thumbnail, description, chapters, end screen)"],
    ["split", "Film during the week and on trips, edit in the Sunday creative block"],
  ], ["Postcard 02 online", "Your plan has 2 published by the end of June."]),
  st(6, "2027-08", "Every trip becomes a video", "Come home from each trip with footage you can actually cut.", [
    ["shotlist", "A trip shot list: arrival, the place wide, food, the two of you, why you came, a goodbye"],
    ["kit", "A packing list: batteries, cards, mic, a small tripod"],
    ["nightly", "Each evening: back up the footage and write three notes on the day"],
  ], ["Turn one trip into a published video", "Then do it for every trip after that."]),
  st(7, "2027-09", "Learn from the numbers", "Use YouTube Studio to make the next video better, not to judge the last.", [
    ["metrics", "Read impressions, click-through rate, average view duration and the retention graph"],
    ["compare", "Compare your videos so far: what kept people watching?"],
    ["one", "Change one thing per video (title, thumbnail or the first 30 seconds)"],
    ["comments", "Reply to every comment"],
  ], ["Write down one thing to keep and one to change", "Based on your first four videos."]),
  st(8, "2027-12", "Six and still enjoying it", "6 videos by December (more only if time allows), and still loving making them.", [
    ["steady", "Keep the every-two-months rhythm through the autumn"],
    ["reflect", "Year-end look back: which video was the most fun to make, and why?"],
  ], ["The 6th video goes online", "Your plan: December 2027."]),
];

/** A stage is done when its steps and its ship task are ticked. The current stage is the first that isn't. */
export function currentYtStage(done: Iterable<string>) {
  const d = new Set(done);
  return YT_STAGES.find((s) => !s.steps.every((x) => d.has(x.key)) || !d.has(s.ship.key)) ?? null;
}

export const YT_KEYS = new Set(YT_STAGES.flatMap((s) => [...s.steps.map((x) => x.key), s.ship.key]));

/* ---- Video pipeline ---- */
export const VIDEO_STAGES = ["idea", "script", "film", "edit", "published"] as const;
export type VideoStage = (typeof VIDEO_STAGES)[number];
export const VIDEO_STAGE_LABEL: Record<VideoStage, string> = { idea: "Idea", script: "Script", film: "Film", edit: "Edit", published: "Published" };
export const VIDEO_KINDS = {
  trip: "Travel", life: "Daily life", books: "Books", update: "Life update", slow: "Slow living", city: "City walk", other: "Other",
} as const;
export type VideoKind = keyof typeof VIDEO_KINDS;
