import { getMe } from "@/lib/me";
import { getRoadmap } from "@/lib/roadmap";
import { DUTCH_TOPICS, RESOURCES, itemLabel } from "@/lib/resources";
import roadmapSeed from "../../../../seed/roadmap.json";
import ResourcesClient, { type Group } from "./ResourcesClient";

export const dynamic = "force-dynamic";

/** Python items: S1's study items and Tier 4's B1, whether they're spread across sprints or in one block. */
const PY_KEYS = new Set([
  ...(roadmapSeed.sprints.find((s) => s.id === "s1")?.items.map((i) => i.id) ?? []),
  ...(roadmapSeed.tier4.find((s) => s.id === "b1")?.itemIds ?? []),
]);

export default async function ResourcesPage() {
  const me = (await getMe())!;
  const rm = await getRoadmap(me);

  // Roadmap groups in the person's own order (with done ticks); without a roadmap (Ali), the seed's order.
  const sprintGroups: Group[] = rm.sprints.length
    ? rm.sprints.filter((sp) => sp.items.length).map((sp) => ({
        id: sp.key, kind: "sprint", tier: sp.tier, tierName: sp.tierName,
        title: sp.parked ? sp.title : `${sp.seq}. ${sp.title}`, current: sp.status === "current", parked: sp.parked,
        items: sp.items.map((i) => ({ key: i.key, label: itemLabel(i.key, i.label), done: i.done, python: !!i.python || PY_KEYS.has(i.key), resources: RESOURCES[i.key] ?? [] })),
      }))
    : [...roadmapSeed.sprints.map((sp) => ({ id: sp.id, tier: sp.tier, title: sp.title, keys: sp.items.map((i) => [i.id, i.label] as const) })),
       ...roadmapSeed.tier4.map((sp) => ({ id: sp.id, tier: sp.tier, title: sp.title, keys: sp.itemIds.map((k) => [k, k.replace(/-/g, " ")] as const) }))]
        .filter((sp) => sp.keys.length)
        .map((sp) => ({
          id: sp.id, kind: "sprint", tier: sp.tier, tierName: roadmapSeed.tiers[String(sp.tier) as "1"], title: sp.title,
          current: false, parked: false,
          items: sp.keys.map(([key, label]) => ({ key, label: itemLabel(key, label), done: false, python: PY_KEYS.has(key), resources: RESOURCES[key] ?? [] })),
        }));

  const dutch: Group = {
    id: "dutch", kind: "dutch", tier: 0, tierName: "Dutch", title: "Dutch, from zero to A1", current: false, parked: false,
    items: DUTCH_TOPICS.map((t) => ({ key: t.key, label: t.label, done: false, python: false, resources: RESOURCES[t.key] ?? [] })),
  };

  return <ResourcesClient groups={[dutch, ...sprintGroups]} />;
}
