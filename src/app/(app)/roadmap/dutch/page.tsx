import { getMe } from "@/lib/me";
import { getDutchRoadmap } from "@/lib/dutch-roadmap";
import { DUTCH_START } from "@/lib/dutch-plan";
import { todayISO } from "@/lib/dates";
import DutchClient from "./DutchClient";

export const dynamic = "force-dynamic";

export default async function DutchPage() {
  const me = (await getMe())!;
  const rm = await getDutchRoadmap(me);
  return <DutchClient {...rm} started={todayISO(me.timezone) >= DUTCH_START} start={DUTCH_START} />;
}
