"use client";
import { useState } from "react";
import { useSave } from "@/lib/useSave";

type Props = {
  secretSet: boolean; feedUrl: string | null; calendarHost: string | null;
  telegram: { ready: boolean; bot: string | null; link: string | null; linked: boolean };
  digest: { key: string | null; url: string; host: string; last: string | null };
};

export default function ConnectionsClient(p: Props) {
  const cal = useSave();
  const tg = useSave();
  const [ics, setIcs] = useState("");
  const [copied, setCopied] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [keyCopied, setKeyCopied] = useState(false);
  const webcal = p.feedUrl?.replace(/^https?:/, "webcal:");

  return (
    <main className="band">
      <div className="wrap">
        <h1>Connections</h1>
        <p className="lede">Your Google Calendar on Today, Life OS in your calendar, and a Telegram bot for logging and a morning brief.</p>
        {!p.secretSet && <p className="err">LINK_SECRET isn&apos;t set in Vercel yet, so the calendar feed and Telegram linking are off.</p>}

        <div className="cards2" style={{ marginTop: 20 }}>
          <section className="panel conn">
            <h3>Google Calendar</h3>
            <h4>Your events on Today</h4>
            {p.calendarHost ? (
              <>
                <p className="small"><span className="ok-dot" /> Connected ({p.calendarHost}). Today shows your events above the plan, refreshed every 10 minutes.</p>
                <button className="linkbtn sm" disabled={cal.busy} onClick={() => cal.call("PUT", "/api/connections/calendar", { icsUrl: null })}>Disconnect</button>
              </>
            ) : (
              <>
                <p className="small muted">In Google Calendar on a computer: Settings → your calendar → Integrate calendar → copy <b>Secret address in iCal format</b>, then paste it here. It&apos;s read-only, and it stays on the server.</p>
                <form className="row" onSubmit={(e) => { e.preventDefault(); cal.call("PUT", "/api/connections/calendar", { icsUrl: ics }).then(() => setIcs("")); }}>
                  <input className="inp" type="url" inputMode="url" autoComplete="off" placeholder="https://calendar.google.com/calendar/ical/…/basic.ics" value={ics} onChange={(e) => setIcs(e.target.value)} style={{ flex: 1, minWidth: 0 }} />
                  <button className="btn primary" disabled={cal.busy || !ics}>Connect</button>
                </form>
              </>
            )}
            {cal.error && <p className="err">{cal.error}</p>}
            <h4>Life OS in your calendar</h4>
            <p className="small muted">Your weekly plan (study, gym, runs…) as repeating events, plus each sprint&apos;s forecast end date. Google refreshes subscribed calendars every few hours.</p>
            {p.feedUrl ? (
              <div className="row">
                <a className="btn primary" href={`https://calendar.google.com/calendar/render?cid=${encodeURIComponent(webcal!)}`} target="_blank" rel="noreferrer">Add to Google Calendar</a>
                <button className="linkbtn sm" onClick={() => { navigator.clipboard.writeText(p.feedUrl!); setCopied(true); }}>{copied ? "Copied ✓" : "Copy feed address"}</button>
              </div>
            ) : <p className="small muted">Needs LINK_SECRET.</p>}
          </section>

          <section className="panel conn">
            <h3>Telegram</h3>
            {!p.telegram.ready ? (
              <p className="small muted">Not set up yet. Create a bot with @BotFather, then add TELEGRAM_BOT_TOKEN (and LINK_SECRET, CRON_SECRET) in Vercel and redeploy.</p>
            ) : (
              <>
                <p className="small">{p.telegram.bot ? <>Bot: <a href={`https://t.me/${p.telegram.bot}`} target="_blank" rel="noreferrer">@{p.telegram.bot}</a></> : "The bot token didn't work: check TELEGRAM_BOT_TOKEN."}</p>
                <ol className="steps small">
                  <li>
                    Point the bot at this app (once per domain).{" "}
                    <button className="linkbtn sm" disabled={tg.busy} onClick={async () => { setNote(null); if (await tg.call("POST", "/api/telegram/register", {})) setNote("Webhook set ✓"); }}>Set webhook</button>
                  </li>
                  <li>
                    {p.telegram.linked ? <><span className="ok-dot" /> This account is linked. </> : <>Link your chat: </>}
                    {p.telegram.link && !p.telegram.linked && <a className="btn primary sm" href={p.telegram.link} target="_blank" rel="noreferrer">Connect Telegram</a>}
                    {p.telegram.linked && <button className="linkbtn sm" disabled={tg.busy} onClick={() => tg.call("DELETE", "/api/telegram/link", {})}>Unlink</button>}
                  </li>
                  {p.telegram.linked && (
                    <li>
                      <button className="linkbtn sm" disabled={tg.busy} onClick={async () => { setNote(null); if (await tg.call("POST", "/api/telegram/test", {})) setNote("Sent ✓ Check Telegram."); }}>Send today&apos;s brief now</button>
                    </li>
                  )}
                </ol>
                {note && <p className="small">{note}</p>}
                {tg.error && <p className="err">{tg.error}</p>}
                <h4>What it does</h4>
                <p className="small muted">A brief around 7:00 with your calendar, plan, weekly goals and the next roadmap item. Log by command: /gym, /run 5.2 31, /study 45, /log datenight, /undo, /today.</p>
              </>
            )}
          </section>

          <section className="panel conn">
            <h3>Email digest</h3>
            <p className="small muted">Every morning a Claude scheduled task reads your Gmail, writes a short digest with a task list and newsletter summaries, and posts it here. Life OS stores it on <a href="/inbox">Inbox</a>, adds the tasks, and sends it to your Telegram chat.</p>
            {p.digest.last
              ? <p className="small"><span className="ok-dot" /> Last digest: {p.digest.last}. <a href="/inbox">Open Inbox</a></p>
              : <p className="small">No digest received yet.</p>}
            <h4>Connect Claude (once)</h4>
            {p.digest.key ? (
              <ol className="steps small">
                <li>
                  Copy your ingest key.{" "}
                  <button className="linkbtn sm" onClick={() => { navigator.clipboard.writeText(`Bearer ${p.digest.key}`); setKeyCopied(true); }}>{keyCopied ? "Copied ✓" : "Copy key"}</button>
                </li>
                <li>In Claude, open the Life OS project settings → Cloud environment → the gear beside <b>Default</b> → <b>Network secrets</b>. Add host <code>{p.digest.host}</code>, header <code>Authorization</code>, and paste the key as the value.</li>
              </ol>
            ) : <p className="small muted">Needs LINK_SECRET.</p>}
            <p className="small muted">The key only lets Claude post digests for you; it can&apos;t read anything. Changing LINK_SECRET revokes it.</p>
          </section>
        </div>
      </div>
    </main>
  );
}
