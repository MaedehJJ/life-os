import { getMe } from "@/lib/me";
import { getMoney } from "@/lib/data";
import { PLAN_YEAR } from "@/lib/config";
import { todayISO } from "@/lib/dates";
import { TOPIC_IDS } from "@/lib/money-learning";
import MoneyClient from "./MoneyClient";

export const dynamic = "force-dynamic";

export default async function MoneyPage() {
  const me = (await getMe())!;
  const d = await getMoney(me, PLAN_YEAR);
  return (
    <MoneyClient
      year={PLAN_YEAR}
      today={todayISO(me.timezone)}
      months={d.months}
      trips={d.trips.map((t) => ({ id: t.id, title: t.title, country: t.country, month: t.month, estCost: t.estCost, actualCost: t.actualCost, status: t.status }))}
      budgets={d.budgets.map((b) => ({ id: b.id, pot: b.pot, title: b.title, amount: b.amount, from: b.from, to: b.to, spent: b.spent }))}
      learning={{ done: (me.settings?.moneyLearned ?? []).filter((id) => TOPIC_IDS.has(id)).length, total: TOPIC_IDS.size }}
      entries={d.entries.map((e) => ({ id: e.id, pot: e.pot, day: e.day, amount: e.amount, note: e.note }))}
    />
  );
}
