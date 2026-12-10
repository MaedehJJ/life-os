import { getMe } from "@/lib/me";
import { digestBlocks, doneTasks, openTasks, recentDigests, type Newsletter } from "@/lib/inbox";
import { longDate, todayISO } from "@/lib/dates";
import TaskList from "@/components/TaskList";
import AddTask from "./AddTask";
import Digest from "./Digest";

export const dynamic = "force-dynamic";

export default async function InboxPage() {
  const me = (await getMe())!;
  const today = todayISO(me.timezone);
  const [digests, open, done] = await Promise.all([recentDigests(me, 8), openTasks(me), doneTasks(me, 8)]);
  const [latest, ...older] = digests;
  const fromEmail = open.filter((t) => t.source === "email").length;

  return (
    <main>
      <section className="today-hero inbox-hero">
        <div className="wrap">
          <p className="eyebrow">Inbox</p>
          <h1>{latest ? (latest.day === today ? "Today's mail" : `Mail of ${longDate(latest.day)}`) : "Your email, digested"}</h1>
          <p style={{ margin: "10px 0 0", color: "var(--onmoss2)", fontSize: 14 }}>
            {latest
              ? <><b style={{ color: "var(--gold)" }}>{open.length} open task{open.length === 1 ? "" : "s"}</b>{fromEmail ? ` · ${fromEmail} from email` : ""} · {(latest.newsletters as Newsletter[]).length} newsletter{(latest.newsletters as Newsletter[]).length === 1 ? "" : "s"} · {latest.threadRefs.length} thread{latest.threadRefs.length === 1 ? "" : "s"} read</>
              : "Every morning Claude reads your Gmail, writes a digest, pulls out tasks and sends it to Telegram. The first one lands here."}
          </p>
        </div>
      </section>

      <section className="tsec" style={{ paddingBottom: 32 }}>
        <div className="wrap tgrid">
          <div>
            <h2 style={{ fontSize: 24, marginBottom: 12 }}>Digest</h2>
            {latest ? <Digest blocks={digestBlocks(latest.summaryMd)} /> : <p className="empty">No digest yet. Set it up under More → Connections → Email digest.</p>}
            {latest && (latest.newsletters as Newsletter[]).length > 0 && (
              <>
                <h2 style={{ fontSize: 24, margin: "28px 0 12px" }}>Newsletters</h2>
                <div className="news">
                  {(latest.newsletters as Newsletter[]).map((n, i) => (
                    <article key={i} className="newsitem">
                      <small>{n.sender}</small>
                      <b>{n.url ? <a href={n.url} target="_blank" rel="noreferrer">{n.title}</a> : n.title}</b>
                      <p>{n.summary}</p>
                    </article>
                  ))}
                </div>
              </>
            )}
            {older.length > 0 && (
              <>
                <h2 style={{ fontSize: 24, margin: "28px 0 12px" }}>Earlier</h2>
                {older.map((d) => (
                  <details key={d.id} className="olddigest">
                    <summary>{longDate(d.day)}</summary>
                    <Digest blocks={digestBlocks(d.summaryMd)} />
                  </details>
                ))}
              </>
            )}
          </div>
          <div>
            <h2 style={{ fontSize: 24, marginBottom: 12 }}>Tasks</h2>
            <div className="card">
              <TaskList tasks={open} today={today} />
              <AddTask />
            </div>
            {done.length > 0 && (
              <details className="olddigest" style={{ marginTop: 16 }}>
                <summary>Recently done</summary>
                <div className="card"><TaskList tasks={done} today={today} /></div>
              </details>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
