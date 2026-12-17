import { headers } from "next/headers";
import { getMe } from "@/lib/me";
import { linkSecret } from "@/lib/secret";
import { keyFor } from "@/lib/keys";
import { botUsername, linkCode, telegramReady } from "@/lib/telegram";
import { recentDigests } from "@/lib/inbox";
import { mcpToken } from "@/lib/mcp";
import ConnectionsClient from "./ConnectionsClient";

export const dynamic = "force-dynamic";

export default async function ConnectionsPage() {
  const me = (await getMe())!;
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  const feedToken = keyFor("cal", me);
  const bot = telegramReady() ? await botUsername() : null;
  const code = linkCode(me.id);
  const mcp = mcpToken(me);
  const [lastDigest] = await recentDigests(me, 1).catch(() => []);
  let calHost: string | null = null;
  try { calHost = me.settings?.calendarIcsUrl ? new URL(me.settings.calendarIcsUrl).hostname : null; } catch {}
  return (
    <ConnectionsClient
      secretSet={!!linkSecret()}
      feedUrl={feedToken ? `${origin}/api/calendar/feed/${feedToken}.ics` : null}
      calendarHost={calHost}
      telegram={{
        ready: telegramReady(), bot,
        link: bot && code ? `https://t.me/${bot}?start=${code}` : null,
        linked: !!me.settings?.telegramChatId,
      }}
      mcpUrl={mcp ? `${origin}/api/mcp/${mcp}` : null}
      digest={{ key: keyFor("ingest", me), url: `${origin}/api/ingest/email-digest`, host: h.get("host") ?? "", last: lastDigest?.day ?? null }}
    />
  );
}
