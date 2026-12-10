"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

export type TaskRow = { id: number; title: string; due: string | null; done: boolean; source: string; sourceUrl: string | null };

const dueLabel = (due: string | null, today: string) => {
  if (!due) return null;
  if (due < today) return { text: "Overdue", late: true };
  if (due === today) return { text: "Today", late: true };
  const d = new Date(`${due}T00:00:00Z`);
  return { text: d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }), late: false };
};

/** Tick-off list for tasks (email or manual). Optimistic: ticking hides the row at once, the server catches up. */
export default function TaskList({ tasks, today, limit, empty = "Nothing open. Inbox zero for tasks." }: { tasks: TaskRow[]; today: string; limit?: number; empty?: string }) {
  const router = useRouter();
  const [hidden, setHidden] = useState<Set<number>>(new Set());
  const [err, setErr] = useState<string | null>(null);
  const shown = tasks.filter((t) => !hidden.has(t.id));
  const list = limit ? shown.slice(0, limit) : shown;

  const toggle = async (t: TaskRow) => {
    setErr(null);
    setHidden((h) => new Set(h).add(t.id));
    const res = await fetch(`/api/tasks/${t.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ done: !t.done }) }).catch(() => null);
    if (!res?.ok) { setHidden((h) => { const n = new Set(h); n.delete(t.id); return n; }); setErr("Couldn't save. Check your connection."); return; }
    router.refresh();
  };

  if (!list.length) return <p className="empty">{empty}</p>;
  return (
    <>
      {list.map((t) => {
        const d = dueLabel(t.due, today);
        return (
          <div key={t.id} className={`ln task${t.done ? " done" : ""}`}>
            <label className="lab">
              <input type="checkbox" className="ck" checked={t.done} onChange={() => toggle(t)} />
              <span>{t.title}</span>
            </label>
            <span className="tmeta">
              {d && <span className={`due${d.late ? " late" : ""}`}>{d.text}</span>}
              {t.source === "email" && (t.sourceUrl
                ? <a href={t.sourceUrl} target="_blank" rel="noreferrer" title="Open the email" className="src">✉</a>
                : <span className="src" title="From email">✉</span>)}
            </span>
          </div>
        );
      })}
      {limit && shown.length > limit && <p className="oneoff">+{shown.length - limit} more in Inbox</p>}
      {err && <p className="err">{err}</p>}
    </>
  );
}
