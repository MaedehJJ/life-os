import Link from "next/link";
import type { User } from "@/db/schema";
import { openTasks } from "@/lib/inbox";
import TaskList from "@/components/TaskList";

/** Open tasks (mostly from the email digest) on Today, under the month checklist. Hidden when there are none. */
export default async function InboxToday({ me, day }: { me: User; day: string }) {
  const tasks = await openTasks(me).catch(() => []);
  if (!tasks.length) return null;
  return (
    <div className="inboxcard" style={{ marginTop: 24 }}>
      <div className="row" style={{ justifyContent: "space-between", marginBottom: 12 }}>
        <h2 style={{ fontSize: 24 }}><Link href="/inbox">Tasks</Link></h2>
        <Link href="/inbox" className="more">Inbox →</Link>
      </div>
      <div className="card"><TaskList tasks={tasks} today={day} limit={5} /></div>
    </div>
  );
}
