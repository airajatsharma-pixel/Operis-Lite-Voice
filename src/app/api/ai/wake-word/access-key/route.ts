import { getPicovoiceAccessKey, getPicovoiceAccessKeyError } from "@/lib/wake-word/config";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

/**
 * Porcupine WASM must receive the AccessKey in the browser.
 * Keep the key in a server env var and issue it only to authenticated users.
 * Restrict allowed domains for this key in the Picovoice Console.
 */
export async function GET() {
  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const configError = getPicovoiceAccessKeyError();
  if (configError) {
    return Response.json({ error: configError }, { status: 503 });
  }

  return Response.json({ accessKey: getPicovoiceAccessKey() });
}
