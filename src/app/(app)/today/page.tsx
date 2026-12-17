import { Suspense } from "react";
import { getMe } from "@/lib/me";
import { getToday } from "@/lib/data";
import TodayClient from "./TodayClient";
import CalendarToday from "./CalendarToday";
import InboxToday from "./InboxToday";
import FoodToday from "./FoodToday";
import TrainToday from "./TrainToday";

export const dynamic = "force-dynamic";

export default async function TodayPage({ searchParams }: { searchParams: Promise<{ log?: string }> }) {
  const me = (await getMe())!;
  const [data, { log }] = await Promise.all([getToday(me), searchParams]);
  // The calendar is fetched from Google, so it streams in after the page instead of holding it up.
  const calendar = me.settings?.calendarIcsUrl
    ? <Suspense fallback={<p className="calnote">Loading your calendar…</p>}><CalendarToday url={me.settings.calendarIcsUrl} day={data.day} tz={me.timezone} /></Suspense>
    : null;
  const training = <Suspense fallback={null}><TrainToday me={me} day={data.day} /></Suspense>;
  const inbox = <>
    <Suspense fallback={null}><FoodToday me={me} day={data.day} /></Suspense>
    <Suspense fallback={null}><InboxToday me={me} day={data.day} /></Suspense>
  </>;
  return <TodayClient name={me.name} {...data} autoLog={log ?? null} calendar={calendar} inbox={inbox} training={training} />;
}
