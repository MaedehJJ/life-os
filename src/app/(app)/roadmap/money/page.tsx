import { getMe } from "@/lib/me";
import { todayISO } from "@/lib/dates";
import LearnClient from "./LearnClient";

export const dynamic = "force-dynamic";

export default async function MoneyLearnPage() {
  const me = (await getMe())!;
  return <LearnClient learned={me.settings?.moneyLearned ?? []} today={todayISO(me.timezone)} />;
}
