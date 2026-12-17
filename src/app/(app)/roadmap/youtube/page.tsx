import { getMe } from "@/lib/me";
import { getYouTube } from "@/lib/youtube";
import YouTubeClient from "./YouTubeClient";

export const dynamic = "force-dynamic";
export const metadata = { title: "YouTube" };

export default async function YouTubePage({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const me = (await getMe())!;
  const [yt, { view }] = await Promise.all([getYouTube(me), searchParams]);
  return <YouTubeClient {...yt} view={view === "roadmap" ? "roadmap" : "pipeline"} />;
}
