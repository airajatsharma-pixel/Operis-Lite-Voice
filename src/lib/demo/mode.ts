/**
 * Hackathon demo switch. Server-only — do not prefix with NEXT_PUBLIC_.
 * True opens the voice screen without Supabase login.
 * A real Supabase URL with this unset or false still requires login.
 */
function isPlaceholderSupabase(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ?? "";
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim() ?? "";
  if (!url || !key) return true;
  if (url.includes("your-project.supabase.co")) return true;
  if (key === "your_supabase_anon_key" || /^your[-_]/i.test(key)) return true;
  return false;
}

export function isOperisDemoMode(): boolean {
  if (process.env.OPERIS_DEMO_MODE?.trim().toLowerCase() === "true") return true;
  return isPlaceholderSupabase();
}
