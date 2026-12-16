import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import SignOut from "@/components/SignOut";
import { devUser } from "@/lib/auth-mode";
import { getMe } from "@/lib/me";
import Tabs from "@/components/Tabs";
import SyncAgent from "@/components/SyncAgent";
import QuickAdd, { type QuickGoal } from "@/components/QuickAdd";
import { and, asc, eq, isNotNull } from "drizzle-orm";
import { db, schema as s } from "@/db";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  if (!devUser) {
    const { userId } = await auth();
    if (!userId) redirect("/sign-in");
  }
  const me = await getMe();
  if (!me) {
    return (
      <main className="gate-page">
        <div>
          <h1>Not invited yet</h1>
          <p>Life OS is for Maede and Ali. This account's email isn't on the list. If it should be, add it as MAEDE_EMAIL or ALI_EMAIL and re-run the seed.</p>
          <SignOut />
        </div>
      </main>
    );
  }
  // One-tap and minutes goals for the quick-add button (runs go through the run timer instead).
  const quick: QuickGoal[] = (await db.select({ key: s.goals.key, title: s.goals.title, kind: s.goals.logKind, tapValue: s.goals.tapValue })
    .from(s.goals).where(and(eq(s.goals.userId, me.id), eq(s.goals.active, true), isNotNull(s.goals.logKind))).orderBy(asc(s.goals.sort)).catch(() => []))
    .flatMap((g): QuickGoal[] => g.key && (g.kind === "tap" || g.kind === "minutes")
      ? [{ key: g.key, title: g.title, kind: g.kind, tapValue: g.tapValue }] : []);
  return (
    <div className="shell">
      <Tabs />
      {children}
      <QuickAdd goals={quick} />
      <SyncAgent />
    </div>
  );
}
