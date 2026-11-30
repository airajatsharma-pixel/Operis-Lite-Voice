import { isOperisDemoMode } from "@/lib/demo/mode";
import { clientIp, isSameOriginRequest, rateLimit, retryAfterSeconds } from "@/lib/demo/request-guard";
import { getPicovoiceAccessKey, getPicovoiceAccessKeyError } from "@/lib/wake-word/config";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

const DEMO_WAKE_LIMIT = 30;
const DEMO_WAKE_WINDOW_MS = 60 * 60 * 1000;

/**
 * Porcupine WASM must receive the AccessKey in the browser.
 * The key stays in a server env var and is issued per request, never bundled.
 * Restrict allowed domains for this key in the Picovoice Console to localhost
 * and the public Vercel origin. Demo mode adds a same-origin check and a rate limit.
 */
export async function GET(request: Request) {
  if (isOperisDemoMode()) {
    if (!isSameOriginRequest(request)) {
      return Response.json(
        { error: "This demo only accepts requests from the Operis Voice page." },
        { status: 403, headers: { "Cache-Control": "no-store" } }
      );
    }

    const limited = rateLimit(`wake:${clientIp(request)}`, DEMO_WAKE_LIMIT, DEMO_WAKE_WINDOW_MS);
    const globalLimited = rateLimit("wake:global", 300, DEMO_WAKE_WINDOW_MS);
    if (!limited.ok || !globalLimited.ok) {
      const retryAfterSec = Math.max(retryAfterSeconds(limited), retryAfterSeconds(globalLimited));
      return Response.json(
        { error: "Wake-word demo limit reached. Tap the microphone to talk instead." },
        {
          status: 429,
          headers: {
            "Retry-After": String(retryAfterSec),
            "Cache-Control": "no-store",
          },
        }
      );
    }
  } else {
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }
  }

  const configError = getPicovoiceAccessKeyError();
  if (configError) {
    return Response.json(
      { error: configError },
      { status: 503, headers: { "Cache-Control": "no-store" } }
    );
  }

  return Response.json(
    { accessKey: getPicovoiceAccessKey() },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
