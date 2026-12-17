/**
 * Maede's first 12-week training block (agreed in the health coaching thread, 16 Dec 2026).
 * Strength 3x a week at Basic-Fit (full body, A/B alternating, 50–60 min), run/walk outside 2–3x a week on the
 * other days, a 10-minute mobility routine daily. Built around a lower back with too much inward curve
 * (hyperlordosis) and right-side sciatica: twice as many pulls as pushes, glutes and deep core first,
 * ribs-down bracing, no heavy spinal loading, a light Romanian deadlift only from week 3 if the leg stays quiet.
 * Static content: edit here, no migration. Progress lives in logs (gym/run goals) and users.settings.
 */

export type Exercise = {
  key: string;
  name: string;
  sets: number;
  reps: string; // "8–10", "10 per side", "30 s per side"
  rest: number; // seconds
  /** Weighted exercises get a kg field per set. */
  load: boolean;
  cues: string[];
  /** Swap if it hurts or the machine is taken. */
  swap?: string;
  /** Only from this week on. */
  fromWeek?: number;
};

export type Step = { name: string; detail: string; seconds?: number; perSide?: boolean };

export type Strength = { key: "A" | "B"; title: string; focus: string; warmup: Step[]; exercises: Exercise[]; cooldown: Step[] };

const yt = (q: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q + " proper form")}`;
export const howTo = (e: Exercise) => yt(e.name.replace(/\(.*?\)/g, "").trim());

export const BRACE = "Before every rep: breathe out and pull your ribs down toward your hips, like zipping up tight jeans. That keeps your lower back from arching under load.";

export const MOBILITY: Step[] = [
  { name: "Cat-cow", detail: "8 slow reps on hands and knees. Round up fully, then let the back sag only a little.", seconds: 60 },
  { name: "Half-kneeling hip flexor stretch", detail: "Back knee on a pad. Squeeze the glute of the back leg and tuck the tailbone under; you'll feel the front of that hip. Don't lean back.", seconds: 30, perSide: true },
  { name: "Figure-4 stretch", detail: "On your back, ankle over the opposite knee, pull the bottom leg toward you. Stretches the piriformis, right next to the sciatic nerve.", seconds: 30, perSide: true },
  { name: "Glute bridge", detail: "2 × 10, pause 2 s at the top. Push through the heels, ribs down, don't arch at the top.", seconds: 75 },
  { name: "Dead bug", detail: "2 × 6 per side. Lower back pressed into the floor the whole time; only go as far as you can keep it there.", seconds: 75 },
  { name: "Sciatic nerve glide", detail: "Sit tall. Straighten the right knee while lifting your head, bend the knee while dropping your head. 10 slow reps. Gentle: it should never cause tingling.", seconds: 45 },
  { name: "Child's pose", detail: "Knees wide, reach forward, breathe into your lower back.", seconds: 30 },
];

/** 2-minute desk break (calendar reminders on weekdays link here). Standing, no mat needed. */
export const POSTURE: Step[] = [
  { name: "Stand up and walk", detail: "Get a glass of water. Sitting is the problem, any movement helps.", seconds: 20 },
  { name: "Chin tucks", detail: "Stand tall, slide your chin straight back (double chin), hold 2 s. 8 reps.", seconds: 20 },
  { name: "Shoulder blade squeezes", detail: "Arms at your sides, palms forward, squeeze the shoulder blades back and down. Hold 3 s, 6 reps.", seconds: 20 },
  { name: "Doorway chest stretch", detail: "Forearms on the door frame, step through gently.", seconds: 20 },
  { name: "Standing hip flexor stretch", detail: "Split stance, back knee soft, squeeze the back glute and tuck the tailbone under.", seconds: 15, perSide: true },
  { name: "Reach and breathe", detail: "Arms overhead, ribs down, three slow breaths into your lower back.", seconds: 15 },
];

const WARMUP: Step[] = [
  { name: "Bike or cross-trainer", detail: "Easy pace, you could chat.", seconds: 300 },
  { name: "Cat-cow", detail: "8 slow reps.", seconds: 60 },
  { name: "Half-kneeling hip flexor stretch", detail: "Glute squeezed, tailbone tucked.", seconds: 30, perSide: true },
  { name: "Glute bridge", detail: "1 × 12, pause at the top.", seconds: 45 },
];

const COOLDOWN: Step[] = [
  { name: "Figure-4 stretch", detail: "Lying on your back.", seconds: 30, perSide: true },
  { name: "Doorway chest stretch", detail: "Forearm on the door frame at shoulder height, step through gently. Opens desk shoulders.", seconds: 30, perSide: true },
  { name: "Child's pose", detail: "Breathe into your lower back.", seconds: 30 },
];

export const STRENGTH: Record<"A" | "B", Strength> = {
  A: {
    key: "A", title: "Strength A", focus: "Squat, pull down, glutes", warmup: WARMUP, cooldown: COOLDOWN,
    exercises: [
      { key: "goblet", name: "Goblet squat to a bench", sets: 3, reps: "8–10", rest: 90, load: true,
        cues: ["Hold one dumbbell at your chest, feet shoulder-width", "Sit back and down until you touch the bench, then stand", "Knees follow the toes; ribs down, no arch at the top"],
        swap: "Leg press" },
      { key: "pulldown", name: "Lat pulldown", sets: 3, reps: "10", rest: 75, load: true,
        cues: ["Grip a bit wider than shoulders, lean back slightly", "Pull the bar to your upper chest, elbows down to your pockets", "Don't arch your lower back to move the weight"] },
      { key: "hipthrust", name: "Hip thrust (bench + dumbbell or machine)", sets: 3, reps: "10", rest: 90, load: true,
        cues: ["Upper back on the bench, weight on your hips", "Chin tucked, push through the heels until your body is flat", "Squeeze the glutes at the top; the lower back doesn't arch"],
        swap: "Glute bridge on the floor" },
      { key: "cablerow", name: "Seated cable row", sets: 3, reps: "10", rest: 75, load: true,
        cues: ["Sit tall, slight bend in the knees", "Pull to your lower ribs, shoulder blades back and down", "Pause 1 s, control the way back"] },
      { key: "inclinepress", name: "Incline dumbbell press", sets: 3, reps: "10", rest: 75, load: true,
        cues: ["Bench on a low incline", "Elbows about 45° from your body, not flared", "Feet flat, back stays on the bench"] },
      { key: "facepull", name: "Cable face pull", sets: 3, reps: "12–15", rest: 60, load: true,
        cues: ["Rope at face height", "Pull toward your eyes, hands apart, elbows high", "Finish like a double biceps pose: this is the desk-shoulder fix"] },
      { key: "deadbug", name: "Dead bug", sets: 3, reps: "6 per side", rest: 45, load: false,
        cues: ["Lower back pressed into the floor all the time", "Slowly extend opposite arm and leg, breathe out", "Smaller range if your back lifts"] },
    ],
  },
  B: {
    key: "B", title: "Strength B", focus: "Legs, rows, core, carry", warmup: WARMUP, cooldown: COOLDOWN,
    exercises: [
      { key: "legpress", name: "Leg press", sets: 3, reps: "10", rest: 90, load: true,
        cues: ["Feet hip-width, middle of the platform", "Lower until your hips are about to lift off the seat, not further", "Lower back stays on the pad the whole time"] },
      { key: "rdl", name: "Romanian deadlift (light dumbbells)", sets: 3, reps: "10", rest: 90, load: true, fromWeek: 3,
        cues: ["Soft knees, push your hips back like closing a car door with your bum", "Dumbbells slide down the thighs, back flat; stop at mid-shin or when the hamstrings stop you", "Skip it and tell me if your right leg tingles"] },
      { key: "dbrow", name: "One-arm dumbbell row", sets: 3, reps: "10 per side", rest: 60, load: true,
        cues: ["Hand and knee on a bench, back flat", "Pull the dumbbell to your hip, not your chest", "No twisting"] },
      { key: "splitsquat", name: "Split squat (hold something for balance)", sets: 3, reps: "8 per side", rest: 75, load: true,
        cues: ["Long stance, back heel up", "Drop the back knee straight down", "Tall upper body, ribs down"], swap: "Step-ups onto a low box" },
      { key: "pushup", name: "Incline push-up (hands on a bench or bar)", sets: 3, reps: "8–12", rest: 60, load: false,
        cues: ["Body in one straight line, glutes squeezed", "Chest to the bench, elbows about 45°", "Lower the incline as it gets easy"] },
      { key: "reversefly", name: "Reverse fly (machine or cables)", sets: 3, reps: "12–15", rest: 60, load: true,
        cues: ["Light weight, slow", "Arms wide, squeeze the shoulder blades together", "Shoulders stay down, away from the ears"] },
      { key: "pallof", name: "Pallof press", sets: 3, reps: "10 per side", rest: 45, load: true,
        cues: ["Cable at chest height, stand side-on", "Press the handle straight out and hold 2 s without rotating", "Core does the work; ribs down"] },
      { key: "sideplank", name: "Side plank (knees down to start)", sets: 2, reps: "20–30 s per side", rest: 45, load: false,
        cues: ["Elbow under the shoulder", "Hips high, body in a line", "Go to straight legs when 30 s is easy"] },
      { key: "carry", name: "Farmer's carry", sets: 3, reps: "30 m (about 40 steps, 30 s)", rest: 60, load: true,
        cues: ["A heavy dumbbell in each hand, arms long, shoulders down and back", "Stand tall, ribs down, chin tucked; walk with short, steady steps", "Grip gives out first? Rest and go again. Start around 8–10 kg per hand"],
        swap: "Hold the dumbbells standing still for 30 s if the gym is crowded" },
    ],
  },
};

/** What to watch out for, per exercise. Written for her: sciatica on the right, lower back that arches (hyperlordosis), desk shoulders. */
export const WATCH: Record<string, string[]> = {
  goblet: ["Lower back arching at the top: finish standing with ribs down and glutes squeezed", "Knees caving in: push them out over your little toes", "Heels lifting: sit back more, or put small plates under your heels"],
  pulldown: ["Leaning far back or swinging: the weight is too heavy", "Pulling the bar behind your neck: always in front, to the upper chest", "Shoulders creeping up to your ears: pull them down first, then pull the bar"],
  hipthrust: ["Arching your back to get higher: stop when your body is flat, the glutes do the work", "Feeling it in the hamstrings: move your feet a bit closer", "Feeling it in the lower back: ribs down, chin tucked, smaller range"],
  cablerow: ["Rocking your whole body back: the weight is too heavy", "Rounding or over-arching your back: sit tall, chest proud but ribs down", "Shrugging: lead with your elbows, not your shoulders"],
  inclinepress: ["Elbows flared straight out: keep them about 45° to protect your shoulders", "Arching off the bench: feet flat, back stays on the bench", "Dumbbells crashing together at the top: stop just short"],
  facepull: ["Too heavy and leaning back: this is a light, slow exercise", "Pulling to your chest or neck: aim at your eyes", "Elbows dropping: keep them high, at shoulder level"],
  deadbug: ["Lower back lifting off the floor: make the movement smaller", "Holding your breath: breathe out as the arm and leg go out", "Rushing: slow and controlled is the whole point"],
  legpress: ["Going so deep your hips roll up off the seat: that rounds the lower back, a common sciatica trigger", "Locking your knees at the top: keep a tiny bend", "Knees caving in: push them out in line with your toes"],
  rdl: ["Rounding your back: stop where your back is still flat, even if that's above the knee", "Turning it into a squat: the knees stay soft, the hips go back", "Tingling or numbness in your right leg: stop, skip it for today and tell me"],
  dbrow: ["Twisting your torso to lift the weight: go lighter", "Pulling toward your chest: aim the elbow at your back pocket", "Back sagging or rounding: flat like a table"],
  splitsquat: ["Front knee caving in: keep it over your middle toes", "Leaning forward a lot: stay tall, ribs down", "Stance too short: your front heel should stay down"],
  pushup: ["Hips sagging: that arches your lower back; squeeze glutes and brace", "Head poking forward: neck in line with your body", "Going too low too soon: use a higher bench until 12 clean reps are easy"],
  reversefly: ["Using momentum: light weight, slow, pause at the back", "Shrugging up to your ears: shoulders stay down", "Bending your arms a lot: keep a soft, fixed bend"],
  pallof: ["Letting the cable twist you: the whole point is to stay square", "Arching your back: soft knees, ribs down, glutes on", "Standing too close: step out until you feel the pull"],
  sideplank: ["Hips sinking: drop to your knees rather than sag", "Elbow not under the shoulder: that strains the shoulder", "Rolling forward or back: body in one straight line"],
  carry: ["Leaning to one side or back: stand tall like a string pulls your head up", "Shoulders rounding forward: shoulders back and down", "Grip slipping: put the weights down safely, rest, then go again"],
};

/** Run/walk progression, outside. Same session Tue/Thu/Sat each week; Saturday is optional in weeks 1–3. */
export type RunPlan = { run: number; walk: number; reps: number; note: string };
export const RUNS: RunPlan[] = [
  { run: 60, walk: 90, reps: 6, note: "Very easy jog. You should be able to talk in full sentences." },
  { run: 90, walk: 90, reps: 6, note: "Same easy pace, a little longer." },
  { run: 120, walk: 90, reps: 5, note: "Two minutes at a time. Still slow." },
  { run: 180, walk: 90, reps: 4, note: "Three minutes. If the last one is a fight, repeat last week." },
  { run: 240, walk: 90, reps: 4, note: "Four minutes. Slow down rather than stop." },
  { run: 360, walk: 120, reps: 3, note: "Six minutes. Easy: Whoop heart rate mostly in zone 2–3." },
  { run: 480, walk: 120, reps: 3, note: "Eight minutes." },
  { run: 720, walk: 120, reps: 2, note: "Twelve minutes, twice." },
  { run: 900, walk: 90, reps: 2, note: "Fifteen minutes, twice." },
  { run: 1200, walk: 0, reps: 1, note: "Twenty minutes without walking. Your first continuous run." },
  { run: 1500, walk: 0, reps: 1, note: "Twenty-five minutes." },
  { run: 1800, walk: 0, reps: 1, note: "Thirty minutes. Around 4–5 km at an easy pace: 5 km is close." },
];
export const RUN_WARM = 300, RUN_COOL = 300;

export const WEEKS = 12;
export const DEFAULT_START = "2026-12-21";

export type DayPlan = { kind: "A" | "B" | "run" | "rest"; optional?: boolean };

/** Mon/Wed/Fri strength (A-B-A, then B-A-B), Tue/Thu/Sat run, Sunday rest + walk. weekday: 1 = Mon … 7 = Sun. */
export function dayPlan(week: number, weekday: number): DayPlan {
  const odd = week % 2 === 1;
  switch (weekday) {
    case 1: return { kind: odd ? "A" : "B" };
    case 3: return { kind: odd ? "B" : "A" };
    case 5: return { kind: odd ? "A" : "B" };
    case 2: case 4: return { kind: "run" };
    case 6: return { kind: "run", optional: week <= 3 };
    default: return { kind: "rest" };
  }
}

export const runFor = (week: number) => RUNS[Math.min(WEEKS, Math.max(1, week)) - 1];
export const runMinutes = (r: RunPlan) => Math.round((RUN_WARM + RUN_COOL + r.reps * r.run + Math.max(0, r.reps - 1) * r.walk) / 60);
export const exercisesFor = (s: Strength, week: number) => s.exercises.filter((e) => !e.fromWeek || week >= e.fromWeek);

export const PHASES = [
  { from: 1, to: 4, name: "Foundation", text: "Learn the movements and find your weights. Finish every set feeling you could do 3 more reps." },
  { from: 5, to: 8, name: "Build", text: "Add weight when all sets hit the top of the range with 2 reps to spare: the smallest step up (1–2 kg dumbbells, one plate on machines)." },
  { from: 9, to: 12, name: "Strength and stamina", text: "Keep adding weight slowly; runs become continuous. Week 12 ends with a re-test of the three lifts and a 30-minute run." },
];
export const phaseOf = (week: number) => PHASES.find((p) => week >= p.from && week <= p.to) ?? PHASES[0];

/** Pain rules, shown on every session. */
export const PAIN_RULES = "Muscle soreness the next day is normal. Sharp pain, pain that makes you limp, or more numbness or tingling in your leg means stop the exercise and tell Claude.";

export const mmss = (s: number) => (s % 60 ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : `${s / 60}`);

export function sessionLabel(p: DayPlan, week: number) {
  if (p.kind === "A" || p.kind === "B") return { title: STRENGTH[p.kind].title, sub: `${STRENGTH[p.kind].focus} · ~55 min`, href: `/health/train/${p.kind.toLowerCase()}` };
  if (p.kind === "run") {
    const r = runFor(week);
    return { title: `Run${p.optional ? " (optional)" : ""}`, sub: `${r.walk ? `${r.reps} × ${mmss(r.run)} min jog / ${mmss(r.walk)} walk` : `${r.run / 60} min easy`} · ${runMinutes(r)} min`, href: "/health/train/run" };
  }
  return { title: "Rest", sub: "A walk and the 10-minute mobility routine", href: "/health/train/mobility" };
}

