import { getMe } from "@/lib/me";
import { getToday } from "@/lib/data";
import TodayClient from "./TodayClient";

export const dynamic = "force-dynamic";

export default async function TodayPage({ searchParams }: { searchParams: Promise<{ log?: string }> }) {
  const me = (await getMe())!;
  const data = await getToday(me);
  const { log } = await searchParams;
  return <TodayClient name={me.name} {...data} autoLog={log ?? null} />;
}
