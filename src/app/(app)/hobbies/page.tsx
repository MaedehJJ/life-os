import { getMe } from "@/lib/me";
import { hobbyLab } from "@/lib/hobbies";
import HobbyLab from "./HobbyLab";

export const dynamic = "force-dynamic";
export const metadata = { title: "Hobby lab" };

export default async function HobbiesPage() {
  const me = (await getMe())!;
  const lab = await hobbyLab(me);
  return <HobbyLab {...lab} />;
}
