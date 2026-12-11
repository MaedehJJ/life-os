import "server-only";
import { and, asc, eq, inArray } from "drizzle-orm";
import { db, schema as s } from "@/db";
import type { User } from "@/db/schema";
import { makeToken, readToken } from "./secret";
import { getToday, getWeek } from "./data";
import { buildExport } from "./export";
import { createLog } from "./logs";
import { todayISO } from "./dates";
import { createArea, createGoal, deleteArea, deleteGoal, ownArea, setVision, updateArea, updateGoal } from "./wheel-store";

/**
 * A small MCP server (Streamable HTTP, stateless, JSON responses) so each person's own Claude can read and fill
 * their wheel. Auth is the URL: /api/mcp/<id>.<sig>, signed with LINK_SECRET and a per-user revision
 * (users.settings.mcpRev), so "Reset link" on Connections revokes the old URL. Every tool acts as that user only;
 * the partner's data is never visible, except goals the partner marked as shared.
 */

export const mcpToken = (u: Pick<User, "id" | "settings">) => makeToken(`mcp:${u.settings?.mcpRev ?? 0}`, u.id, 32);

export async function userForMcpToken(token: string): Promise<User | null> {
  const id = Number(/^(\d{1,9})\./.exec(token)?.[1]);
  if (!id) return null;
  const [u] = await db.select().from(s.users).where(eq(s.users.id, id));
  if (!u) return null;
  return readToken(`mcp:${u.settings?.mcpRev ?? 0}`, token, 32) === u.id ? u : null;
}

const SERVER = { name: "life-os", title: "Life OS", version: "1.0.0" };
const VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];

const INSTRUCTIONS = `Life OS is the person's Wheel-of-Life dashboard (areas of life, each scored 1-10 now and a target, with goals that logs fill in automatically).
Use these tools to run a wheel-of-life session or keep the wheel up to date:
1. Call get_wheel first to see what exists.
2. Areas: talk through each area of life with the person (e.g. health, career, money, relationship, friends, fun, growth, home). For each one agree a score now and a target (1-10), what a good year looks like, the goal sentence, concrete targets, habits and "done when". Save with upsert_area. Give each area its own soft garden colour (#rrggbb), distinct from the others.
3. Goals: every goal has an area, a type (count, range, milestone, boolean, money), a period (day, week, month, year) and a target. Use a range (targetMin-targetMax) when the person gives one (e.g. gym 2-3 a week). Set onToday to put a one-tap log tile on the phone's Today screen. Save with upsert_goal.
4. Optionally write the vision letter (a short letter from the end of the year, first person) with set_vision.
Rules: never invent targets or numbers; ask the person. Prefer realistic targets over optimistic ones. Confirm before removing anything (remove_area also deletes its goals and their logs).
Goals marked "together" are shared with the person's partner: both see them on Today and both people's logs count. Don't create a duplicate of a shared goal; log to it instead.`;

type Json = Record<string, unknown>;
type Tool = {
  name: string; title: string; description: string; inputSchema: Json;
  annotations?: { readOnlyHint?: boolean; destructiveHint?: boolean; idempotentHint?: boolean };
  run: (me: User, args: Json) => Promise<unknown>;
};

class ToolError extends Error {}
const fail = (msg: string): never => { throw new ToolError(msg); };
function check<T extends object>(r: T | { error: string; status?: number }): Exclude<T, { error: string }> {
  if ("error" in r && typeof r.error === "string") fail(r.error);
  return r as Exclude<T, { error: string }>;
}

const strArr = { type: "array", items: { type: "string" } };
const AREA_PROPS = {
  key: { type: "string", description: "Existing area key to update. Leave out to create a new area." },
  name: { type: "string", description: "e.g. Health & body" },
  shortName: { type: "string", description: "Short label for the wheel, max 20 chars" },
  colour: { type: "string", description: "#rrggbb flower colour for this area" },
  role: { type: "string", enum: ["push", "steady", "project"], description: "push = focus this year, steady = maintain, project = a time-boxed project" },
  roleLabel: { type: "string", description: "Label shown on the area, e.g. Push, Steady, Q1 project" },
  scoreNow: { type: "integer", minimum: 1, maximum: 10 },
  scoreTarget: { type: "integer", minimum: 1, maximum: 10 },
  looksLike: { type: "string", description: "What a good year looks like in this area" },
  goal: { type: "string", description: "One-sentence goal for the year" },
  doneWhen: { type: "string" },
  targets: { ...strArr, description: "Concrete targets (text)" },
  niceToHave: { ...strArr, description: "Nice-to-have extras" },
  habits: { ...strArr, description: "Habits (replaces the list)" },
};
const GOAL_PROPS = {
  key: { type: "string", description: "Existing goal key to update. Leave out to create." },
  area: { type: "string", description: "Area key the goal belongs to (required when creating)" },
  title: { type: "string" },
  type: { type: "string", enum: ["count", "range", "milestone", "boolean", "money"] },
  period: { type: "string", enum: ["day", "week", "month", "year"] },
  targetMin: { type: ["number", "null"], description: "Target (count/money) or lower bound (range)" },
  targetMax: { type: ["number", "null"], description: "Upper bound for a range" },
  unit: { type: ["string", "null"], description: "e.g. sessions, km, min (\"min\" goals sum the minutes logged; others count logs)" },
  dueDate: { type: ["string", "null"], description: "YYYY-MM-DD, for milestones" },
  onToday: { type: ["string", "null"], enum: ["tap", "minutes", "run", null], description: "Quick-log tile on Today: tap = one tap, minutes = minute presets, run = km + minutes. null = not on Today" },
  tapValue: { type: ["number", "null"], description: "Value per tap, or default minutes" },
  niceToHave: { type: "boolean" },
  active: { type: "boolean", description: "false hides the goal but keeps its history" },
  shared: { type: "boolean", description: "Share with the partner as a together goal" },
};

async function areaKeyMap(userId: number) {
  const areas = await db.select({ id: s.areas.id, key: s.areas.key }).from(s.areas).where(eq(s.areas.userId, userId));
  return { byId: new Map(areas.map((a) => [a.id, a.key])), byKey: new Map(areas.map((a) => [a.key, a.id])) };
}

const ownGoalByKey = async (userId: number, key: unknown) => {
  if (typeof key !== "string" || !key) return null;
  const [g] = await db.select().from(s.goals).where(and(eq(s.goals.userId, userId), eq(s.goals.key, key)));
  return g ?? null;
};

const TOOLS: Tool[] = [
  {
    name: "get_wheel", title: "Get wheel",
    description: "The person's vision letter, areas (scores, goal, targets, habits) and goals with progress for the current period, plus goals shared with their partner.",
    inputSchema: { type: "object", properties: {} },
    annotations: { readOnlyHint: true },
    async run(me) {
      const areas = await db.select().from(s.areas).where(eq(s.areas.userId, me.id)).orderBy(asc(s.areas.sort));
      const habits = areas.length ? await db.select().from(s.habits).where(inArray(s.habits.areaId, areas.map((a) => a.id))).orderBy(asc(s.habits.sort)) : [];
      const allGoals = await db.select().from(s.goals).where(eq(s.goals.userId, me.id)).orderBy(asc(s.goals.sort));
      const today = await getToday(me);
      const progress = new Map(today.goals.map((g) => [g.id, g]));
      const keyOf = new Map(areas.map((a) => [a.id, a.key]));
      return {
        person: me.name, today: today.day, vision: me.vision ?? null,
        areas: areas.map((a) => ({
          key: a.key, name: a.name, shortName: a.shortName, colour: a.colour, role: a.role, roleLabel: a.roleLabel,
          scoreNow: a.scoreNow, scoreTarget: a.scoreTarget, looksLike: a.looksLike, goal: a.goal, doneWhen: a.doneWhen,
          targets: a.targets, niceToHave: a.niceToHave, habits: habits.filter((h) => h.areaId === a.id).map((h) => h.title),
        })),
        goals: allGoals.map((g) => ({
          key: g.key, area: keyOf.get(g.areaId), title: g.title, type: g.type, period: g.period, targetMin: g.targetMin,
          targetMax: g.targetMax, unit: g.unit, dueDate: g.dueDate, onToday: g.logKind, tapValue: g.tapValue,
          niceToHave: g.niceToHave, active: g.active, shared: g.shared, thisPeriod: progress.get(g.id)?.value ?? null,
        })),
        sharedWithMe: today.goals.filter((g) => g.owner).map((g) => ({
          key: g.key, title: g.title, owner: g.owner, type: g.type, period: g.period, targetMin: g.min, targetMax: g.max, unit: g.unit, thisPeriod: g.value,
        })),
      };
    },
  },
  {
    name: "upsert_area", title: "Create or update an area",
    description: "Create an area of the wheel, or update one by key. Only the fields you pass change. Changing scoreNow also records it in the score history.",
    inputSchema: { type: "object", properties: AREA_PROPS },
    annotations: { idempotentHint: true },
    async run(me, a) {
      if (typeof a.key === "string" && a.key) {
        const area = (await ownArea(me.id, { key: a.key })) ?? fail(`No area with key "${a.key}". Leave key out to create one.`);
        check(await updateArea(me, area, a));
        return { updated: area.key };
      }
      const { area } = check(await createArea(me, a));
      return { created: area.key };
    },
  },
  {
    name: "remove_area", title: "Remove an area",
    description: "Delete an area with all its goals and their logs. Ask the person first.",
    inputSchema: { type: "object", properties: { key: { type: "string" } }, required: ["key"] },
    annotations: { destructiveHint: true },
    async run(me, a) {
      const area = (await ownArea(me.id, { key: String(a.key ?? "") })) ?? fail("No such area");
      await deleteArea(area.id);
      return { removed: area.key };
    },
  },
  {
    name: "upsert_goal", title: "Create or update a goal",
    description: "Create a goal in an area, or update one by key. Only the fields you pass change.",
    inputSchema: { type: "object", properties: GOAL_PROPS },
    annotations: { idempotentHint: true },
    async run(me, a) {
      const { byKey } = await areaKeyMap(me.id);
      const body: Json = { ...a };
      delete body.key; delete body.area; delete body.onToday;
      if (a.area !== undefined) body.areaId = byKey.get(String(a.area)) ?? fail(`No area with key "${a.area}". Create it with upsert_area first.`);
      if (a.onToday !== undefined) body.logKind = a.onToday;
      if (typeof a.key === "string" && a.key) {
        const g = (await ownGoalByKey(me.id, a.key)) ?? fail(`No goal of yours with key "${a.key}". Leave key out to create one.`);
        check(await updateGoal(me, g.id, body));
        return { updated: g.key };
      }
      if (body.areaId === undefined) fail("area is required when creating a goal");
      if (body.type === "milestone" && !body.period) body.period = "year";
      const { goal } = check(await createGoal(me, body));
      return { created: goal.key };
    },
  },
  {
    name: "remove_goal", title: "Remove a goal",
    description: "Delete one of the person's goals and its logs. To keep history, use upsert_goal with active=false instead. Ask first.",
    inputSchema: { type: "object", properties: { key: { type: "string" } }, required: ["key"] },
    annotations: { destructiveHint: true },
    async run(me, a) {
      const g = (await ownGoalByKey(me.id, a.key)) ?? fail("No such goal");
      await deleteGoal(me, g.id);
      return { removed: g.key };
    },
  },
  {
    name: "set_vision", title: "Write the vision letter",
    description: "Set the Year page's vision letter: a short first-person letter from the end of the year, as paragraphs, plus up to 8 [number, label] stats.",
    inputSchema: {
      type: "object", required: ["letter"],
      properties: {
        title: { type: "string", description: "e.g. My 2027" },
        letter: { ...strArr, description: "Paragraphs" },
        sign: { type: "string", description: "Sign-off name" },
        stats: { type: "array", items: { type: "array", items: { type: "string" }, minItems: 2, maxItems: 2 }, description: "e.g. [[\"6\", \"new countries\"]]" },
        note: { type: "string", description: "Small print under the stats" },
      },
    },
    annotations: { idempotentHint: true },
    async run(me, a) { check(await setVision(me, a)); return { ok: true }; },
  },
  {
    name: "log", title: "Log progress",
    description: "Log toward a goal (the person's own or a together goal). value: 1 for a session, minutes for minute goals, km for runs (pass minutes too).",
    inputSchema: {
      type: "object", required: ["goal"],
      properties: {
        goal: { type: "string", description: "Goal key" }, value: { type: "number" },
        minutes: { type: "number", description: "Run duration" }, day: { type: "string", description: "YYYY-MM-DD, default today" },
      },
    },
    async run(me, a) {
      const day = typeof a.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(a.day) ? a.day : undefined;
      const value = typeof a.value === "number" ? a.value : null;
      const meta = typeof a.minutes === "number" ? { minutes: a.minutes } : null;
      const r = await createLog(me, { goalKey: String(a.goal ?? ""), value, meta, day });
      if ("error" in r) fail(r.error === "Unknown goal" ? `No goal with key "${a.goal}"` : r.error!);
      return { logged: a.goal, day: day ?? todayISO(me.timezone), value: value ?? 1 };
    },
  },
  {
    name: "get_week", title: "Get a week",
    description: "Weekly goals by day with totals vs target, and that week's review, for the week containing `day` (default this week).",
    inputSchema: { type: "object", properties: { day: { type: "string", description: "YYYY-MM-DD" } } },
    annotations: { readOnlyHint: true },
    async run(me, a) {
      const day = typeof a.day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(a.day) ? a.day : todayISO(me.timezone);
      return getWeek(me, day);
    },
  },
  {
    name: "get_year", title: "Get a year of data",
    description: "A full year: areas with score history, goals by month, runs, season items, reviews, roadmap and household money. Use for quarterly or yearly reviews.",
    inputSchema: { type: "object", properties: { year: { type: "integer" } } },
    annotations: { readOnlyHint: true },
    async run(me, a) {
      const y = Number.isInteger(a.year) ? Number(a.year) : Number(todayISO(me.timezone).slice(0, 4));
      return buildExport(me, y);
    },
  },
];

type Rpc = { jsonrpc?: string; id?: string | number | null; method?: string; params?: Json };
const ok = (id: Rpc["id"], result: unknown) => ({ jsonrpc: "2.0", id, result });
const err = (id: Rpc["id"], code: number, message: string) => ({ jsonrpc: "2.0", id: id ?? null, error: { code, message } });

/** Handles one JSON-RPC message. Returns null for notifications (no reply). */
export async function handleRpc(me: User, m: Rpc) {
  const isRequest = m && typeof m === "object" && m.id !== undefined && m.id !== null;
  if (!m || typeof m !== "object" || typeof m.method !== "string") return err(m?.id, -32600, "Invalid request");
  if (!isRequest) return null; // notifications/initialized, notifications/cancelled, …
  switch (m.method) {
    case "initialize": {
      const want = String(m.params?.protocolVersion ?? "");
      return ok(m.id, {
        protocolVersion: VERSIONS.includes(want) ? want : VERSIONS[1],
        capabilities: { tools: { listChanged: false } },
        serverInfo: SERVER,
        instructions: INSTRUCTIONS,
      });
    }
    case "ping": return ok(m.id, {});
    case "tools/list":
      return ok(m.id, { tools: TOOLS.map(({ name, title, description, inputSchema, annotations }) => ({ name, title, description, inputSchema, annotations })) });
    case "tools/call": {
      const tool = TOOLS.find((t) => t.name === m.params?.name);
      if (!tool) return err(m.id, -32602, `Unknown tool: ${String(m.params?.name)}`);
      const args = (m.params?.arguments && typeof m.params.arguments === "object" ? m.params.arguments : {}) as Json;
      try {
        const out = await tool.run(me, args);
        return ok(m.id, { content: [{ type: "text", text: JSON.stringify(out) }], isError: false });
      } catch (e) {
        if (!(e instanceof ToolError)) console.error("mcp", tool.name, e);
        return ok(m.id, { content: [{ type: "text", text: e instanceof ToolError ? e.message : "Server error" }], isError: true });
      }
    }
    case "resources/list": return ok(m.id, { resources: [] });
    case "prompts/list": return ok(m.id, { prompts: [] });
    default: return err(m.id, -32601, `Method not found: ${m.method}`);
  }
}
