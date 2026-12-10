/**
 * Local development without Clerk: if there are no Clerk keys AND NODE_ENV is "development",
 * DEV_USER (a seed slug like "maede") is treated as signed in. Production builds (Vercel
 * production and previews run with NODE_ENV=production) always require Clerk.
 */
export const clerkEnabled = !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
export const devUser =
  !clerkEnabled && process.env.NODE_ENV === "development" ? process.env.DEV_USER?.trim() || null : null;
