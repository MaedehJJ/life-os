/**
 * Dutch roadmap: total beginner → A1 → A2, kept separate from the AI Engineering Roadmap.
 * Static on purpose (like the roadmap's study content): ticks live in users.settings.dutchDone, minutes in
 * `log` rows of the `dutch` goal with meta.stage, so there's no table, migration or seed step.
 *
 * Hours: A1 ≈ 80–120 study hours, A2 ≈ 180–250 in total. Stages 1–6 add up to 100 h (A1), 7–12 to 120 h more
 * (≈ 220 h for A2). At ~3 h a week that's A1 around autumn 2027 and A2 in 2028. Duolingo isn't counted.
 */
export type DutchStep = { key: string; label: string; hours: number; topic?: string };
export type DutchStage = {
  key: string; n: number; level: "A1" | "A2"; title: string; goal: string; steps: DutchStep[];
  /** The real-world task that closes the stage (the Dutch version of a sprint's project). */
  task: { key: string; title: string; detail: string };
};

export const DUTCH_START = "2027-01-04";
export const DUTCH_LEVELS = { A1: "Beginner → A1", A2: "A1 → A2" } as const;

const st = (n: number, level: "A1" | "A2", title: string, goal: string, steps: [string, string, number, string?][], task: [string, string]): DutchStage => ({
  key: `d${n}`, n, level, title, goal,
  steps: steps.map(([k, label, hours, topic]) => ({ key: `d${n}-${k}`, label, hours, topic })),
  task: { key: `d${n}-task`, title: task[0], detail: task[1] },
});

export const DUTCH_STAGES: DutchStage[] = [
  st(1, "A1", "Sounds and first words", "Read Dutch out loud without guessing, and introduce yourself.", [
    ["sounds", "The sounds English speakers trip on: g/ch, ui, ij/ei, eu, oe, aa vs a", 4, "dutch-pronunciation"],
    ["greet", "Greetings, please and thank you, introducing yourself", 2, "dutch-course"],
    ["numbers", "Numbers 0–100, prices and telling the time", 3, "dutch-course"],
    ["words", "Your first 150 words (flashcards next to Duolingo)", 3, "dutch-vocab"],
  ], ["Record a one-minute self-introduction", "Say who you are, where you're from, where you live and what you do. Listen back once and note the sounds that are off."]),
  st(2, "A1", "Present tense and de/het", "Make simple, correct sentences about yourself and your home.", [
    ["zijn", "zijn and hebben, and the personal pronouns", 3, "dutch-grammar"],
    ["present", "Regular present tense: ik werk, jij werkt, wij werken", 4, "dutch-grammar"],
    ["dehet", "de and het, een, and plurals (-en, -s)", 4, "dutch-grammar"],
    ["words", "Food, home and family words (about 200 more)", 5, "dutch-vocab"],
  ], ["Order at the bakery or the market only in Dutch", "No switching to English, even if they do. Note one phrase you didn't understand."]),
  st(3, "A1", "Sentences that sound Dutch", "Get word order, questions and negation right, so people stop switching to English.", [
    ["v2", "Word order: the verb in second place (Morgen ga ik…)", 4, "dutch-grammar"],
    ["questions", "Questions: wie, wat, waar, wanneer, hoe, and yes/no questions", 3, "dutch-grammar"],
    ["neg", "niet or geen", 3, "dutch-grammar"],
    ["modals", "kunnen, willen, moeten, mogen, with the infinitive at the end", 4, "dutch-grammar"],
    ["write", "Write 10 sentences about your week and get them checked", 2, "dutch-course"],
  ], ["Ask for help in a shop and understand the answer", "Ask where something is or whether they have it in another size, and follow the reply."]),
  st(4, "A1", "Getting around Utrecht", "Handle trains, appointments and shopping, and start understanding spoken Dutch.", [
    ["transport", "NS, buses, OV-chipkaart and station announcements", 4, "dutch-course"],
    ["dates", "Days, months, dates and making appointments", 3, "dutch-course"],
    ["shopping", "Shopping, paying, sizes and quantities", 3, "dutch-course"],
    ["listen", "Easy Dutch street interviews with Dutch subtitles, 15 minutes a session", 4, "dutch-listening"],
    ["words", "Town, transport and weather words (about 200 more)", 4, "dutch-vocab"],
  ], ["Make an appointment by phone in Dutch", "The hairdresser or the GP assistant. Short is fine; finishing it in Dutch is the point."]),
  st(5, "A1", "Talking about yesterday", "Tell what you did, the way small talk at work actually goes.", [
    ["perfect", "Perfect tense: hebben or zijn + past participle (ge…d/t)", 6, "dutch-grammar"],
    ["irregular", "The 30 most common irregular past participles", 4, "dutch-grammar"],
    ["time", "Time words: gisteren, vorige week, al, nog niet", 2, "dutch-vocab"],
    ["speak", "Taalcafé or practice with Ali: tell your weekend", 6, "dutch-speaking"],
  ], ["Monday small talk at work in Dutch", "Tell a colleague what you did at the weekend, and ask about theirs."]),
  st(6, "A1", "A1 check", "Fill the gaps and prove A1 with a practice exam.", [
    ["gp", "Health and the GP: the body, symptoms, forms", 4, "dutch-course"],
    ["review", "Review the weak spots from stages 1–5", 6, "dutch-grammar"],
    ["read", "Short real texts: letters from the gemeente, signs, menus", 4, "dutch-listening"],
    ["exam", "A1 practice exam: reading, listening, writing, speaking", 6, "dutch-a1"],
  ], ["Pass a free A1 practice exam", "All four parts. If one fails, that's the next two weeks' focus, not a reason to restart."]),
  st(7, "A2", "More verbs", "Use the verbs that make everyday Dutch sound natural.", [
    ["separable", "Separable verbs: opbellen, meenemen, afspreken", 6, "dutch-grammar"],
    ["reflexive", "Reflexive verbs: zich voelen, zich vergissen", 4, "dutch-grammar"],
    ["past", "Simple past (imperfectum) of the common verbs", 6, "dutch-grammar"],
    ["words", "About 250 more words", 4, "dutch-vocab"],
  ], ["Write a short email in Dutch", "To a colleague or the landlord. Send it."]),
  st(8, "A2", "Longer sentences", "Join ideas with because, that and if, with the verb at the end.", [
    ["sub", "omdat, dat, als, wanneer: the verb moves to the end", 8, "dutch-grammar"],
    ["omte", "om te + infinitive", 4, "dutch-grammar"],
    ["er", "er: er is, er zijn, ik heb er twee", 4, "dutch-grammar"],
    ["compare", "Comparisons: groter dan, het grootst", 4, "dutch-grammar"],
  ], ["Explain in Dutch why you moved to Utrecht", "Two minutes, to someone who isn't Ali, with at least three omdat/dat sentences."]),
  st(9, "A2", "Dutch at work", "Follow the small Dutch moments at Rabobank instead of waiting for English.", [
    ["meetings", "Meeting phrases and polite requests: zou je…, kun je…", 5, "dutch-speaking"],
    ["read", "Reading Dutch emails and Teams messages from work", 5, "dutch-listening"],
    ["numbers", "Numbers, dates and money in fast speech", 4, "dutch-listening"],
    ["words", "Work words (about 200 more)", 6, "dutch-vocab"],
  ], ["Stay in Dutch for the first 5 minutes of a meeting", "Small talk and the agenda, without switching to English."]),
  st(10, "A2", "Real listening", "Understand Dutch that wasn't made for learners.", [
    ["nos", "NOS Journaal in Makkelijke Taal, a few times a week", 8, "dutch-listening"],
    ["podcast", "One learner podcast episode a week", 6, "dutch-speaking"],
    ["series", "Jeugdjournaal or a Dutch series with Dutch subtitles", 6, "dutch-listening"],
  ], ["Follow a Makkelijke Taal news item without subtitles", "Then tell Ali what it was about, in Dutch."]),
  st(11, "A2", "Speaking without a script", "Speak when it's unplanned: phone calls, problems, opinions.", [
    ["taalcafe", "A monthly taalcafé", 8, "dutch-speaking"],
    ["calls", "Phone calls: the gemeente, the landlord, a delivery", 4, "dutch-speaking"],
    ["problems", "Describing a problem and complaining politely", 4, "dutch-speaking"],
    ["opinions", "Opinions: ik vind dat…, volgens mij…", 4, "dutch-speaking"],
  ], ["Handle a phone call with a company in Dutch from start to finish", "A real errand, not a practice call."]),
  st(12, "A2", "A2 check", "Prove A2 with practice exams, the level that opens most daily life.", [
    ["review", "Review the weak spots from stages 7–11", 8, "dutch-grammar"],
    ["exams", "A2 practice exams, all four skills", 8, "dutch-a1"],
    ["write", "Short messages and forms", 4, "dutch-course"],
  ], ["Pass an A2 practice exam", "All four parts. B1 (needed later for permanent residence) is the next roadmap."]),
];

export const stageHours = (s: DutchStage) => s.steps.reduce((a, x) => a + x.hours, 0);

/** A stage is done when every step and its task are ticked. The current stage is the first that isn't. */
export function currentStage(done: Iterable<string>) {
  const d = new Set(done);
  return DUTCH_STAGES.find((s) => !s.steps.every((x) => d.has(x.key)) || !d.has(s.task.key)) ?? null;
}

export const ALL_KEYS = new Set(DUTCH_STAGES.flatMap((s) => [...s.steps.map((x) => x.key), s.task.key]));
