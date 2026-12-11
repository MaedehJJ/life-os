import Link from "next/link";
import { getMe } from "@/lib/me";
import SignOut from "@/components/SignOut";
import ThemePicker from "./ThemePicker";

const LINKS = [
  { href: "/inbox", title: "Inbox", text: "Today's email digest, newsletter summaries and the tasks pulled from your mail." },
  { href: "/resources", title: "Resources", text: "Three courses, books, videos or exercises for every roadmap study item and every part of Dutch." },
  { href: "/roadmap", title: "Roadmap", text: "AI Engineering sprints, study items, projects, articles, the weekly radar and a rolling forecast." },
  { href: "/dutch", title: "Dutch roadmap", text: "Twelve stages from total beginner to A1 and A2: topics to tick, a real-life task per stage, and a forecast." },
  { href: "/money", title: "Money", text: "Pots by month, actual vs plan, the Q1 house budget and trip costs. Shared with Ali." },
  { href: "/progress", title: "Progress", text: "Gym per week, runs and pace, savings against the plan." },
  { href: "/reviews", title: "Reviews", text: "Monthly wheel re-score, quarterly review, and the wheel's history." },
  { href: "/goals", title: "Areas and goals", text: "Add, edit or remove areas and goals, and choose what's on Today." },
  { href: "/connections", title: "Connections", text: "Google Calendar on Today, Life OS in your calendar, the Telegram bot and the email digest." },
  { href: "/year/vision", title: "Vision letter", text: "Edit the letter and the year stats." },
];

export default async function MorePage() {
  const me = (await getMe())!;
  return (
    <main className="band">
      <div className="wrap">
        <h1>More</h1>
        <nav className="hub" aria-label="More pages">
          {LINKS.map((l) => <Link key={l.href} href={l.href}><b>{l.title}</b><span>{l.text}</span></Link>)}
        </nav>
        <div className="plain" style={{ marginLeft: 0 }}>
          <p className="lede">Signed in as {me.name}{me.email ? ` (${me.email})` : ""}.</p>
          <h3>Theme</h3>
          <ThemePicker />
          <h3>Install on your phone</h3>
          <p className="lede">In Chrome on Android, open the menu and tap &ldquo;Install app&rdquo;. Today opens offline, and anything you log without a connection syncs when you&apos;re back online. Long-press the app icon for “Log gym” and “Log a run” shortcuts.</p>
          <SignOut />
        </div>
      </div>
    </main>
  );
}
