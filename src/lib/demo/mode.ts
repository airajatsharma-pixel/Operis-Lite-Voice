/**
 * Hackathon demo switch. Server-only — do not prefix with NEXT_PUBLIC_.
 * Unset or any value other than "true" keeps Supabase authentication.
 * Honored in local development and on Vercel.
 */
export function isOperisDemoMode(): boolean {
  return process.env.OPERIS_DEMO_MODE?.trim().toLowerCase() === "true";
}
