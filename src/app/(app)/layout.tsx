import { redirect } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import SignOut from "@/components/SignOut";
import { devUser } from "@/lib/auth-mode";
import { getMe } from "@/lib/me";
import Tabs from "@/components/Tabs";
import SyncAgent from "@/components/SyncAgent";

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
  return (
    <div className="shell">
      <Tabs />
      {children}
      <SyncAgent />
    </div>
  );
}
