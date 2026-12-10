import { getMe } from "@/lib/me";
import { getMonths } from "@/lib/data";
import { PLAN_YEAR } from "@/lib/config";
import { todayISO } from "@/lib/dates";
import MonthClient from "./MonthClient";

export const dynamic = "force-dynamic";

export default async function MonthPage() {
  const me = (await getMe())!;
  const data = await getMonths(me, PLAN_YEAR);
  return <MonthClient year={PLAN_YEAR} today={todayISO(me.timezone)} {...data} />;
}
