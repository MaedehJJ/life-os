import SignOut from "@/components/SignOut";
import { getMe } from "@/lib/me";
import ThemePicker from "./ThemePicker";

export default async function MorePage() {
  const me = (await getMe())!;
  return (
    <main className="band">
      <div className="plain">
        <h1>More</h1>
        <p className="lede">Signed in as {me.name}{me.email ? ` (${me.email})` : ""}.</p>
        <h3>Theme</h3>
        <ThemePicker />
        <h3>Install on your phone</h3>
        <p className="lede">In Chrome on Android, open the menu and tap &ldquo;Install app&rdquo; (or &ldquo;Add to Home screen&rdquo;). Today opens offline, and anything you log without a connection syncs when you&apos;re back online.</p>
        <h3>Coming next</h3>
        <p className="lede">Week view and Sunday review, adding and editing goals and areas, charts for gym, runs and savings, and the AI Engineering Roadmap tracker.</p>
        <SignOut />
      </div>
    </main>
  );
}
