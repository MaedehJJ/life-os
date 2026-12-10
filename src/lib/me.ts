import "server-only";
import { cache } from "react";
import { auth, currentUser } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { db, schema as s } from "@/db";
import { devUser } from "./auth-mode";

/**
 * The signed-in person's app_user row. The seed creates Maede and Ali with their emails;
 * the first sign-in links the Clerk id. Anyone else gets null (the "not invited" screen).
 */
export const getMe = cache(async () => {
  if (devUser) {
    const [u] = await db.select().from(s.users).where(eq(s.users.slug, devUser));
    return u ?? null;
  }
  const { userId } = await auth();
  if (!userId) return null;
  const [linked] = await db.select().from(s.users).where(eq(s.users.clerkId, userId));
  if (linked) return linked;

  const cu = await currentUser();
  const emails = (cu?.emailAddresses ?? [])
    .filter((e) => e.verification?.status === "verified")
    .map((e) => e.emailAddress.toLowerCase());
  for (const email of emails) {
    const [row] = await db.select().from(s.users).where(eq(s.users.email, email));
    if (row && !row.clerkId) {
      const [u] = await db.update(s.users).set({ clerkId: userId }).where(eq(s.users.id, row.id)).returning();
      return u;
    }
  }
  return null;
});

export async function requireMe() {
  const me = await getMe();
  if (!me) throw new Response("Not invited", { status: 403 });
  return me;
}
