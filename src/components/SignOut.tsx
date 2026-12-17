import { clerkEnabled } from "@/lib/auth-mode";
import SignOutButton from "./SignOutButton";

export default function SignOut() {
  if (!clerkEnabled) return <p className="lede">Local dev mode: signed in as DEV_USER without Clerk.</p>;
  return <SignOutButton />;
}
