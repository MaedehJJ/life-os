import { SignOutButton } from "@clerk/nextjs";
import { clerkEnabled } from "@/lib/auth-mode";

export default function SignOut() {
  if (!clerkEnabled) return <p className="lede">Local dev mode: signed in as DEV_USER without Clerk.</p>;
  return <SignOutButton><button className="btn">Sign out</button></SignOutButton>;
}
