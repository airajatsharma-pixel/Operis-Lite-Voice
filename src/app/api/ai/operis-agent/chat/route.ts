import {
  buildOperisKsiSessionId,
  invokeKsiAgent,
} from "@/lib/n8n/ksi-agent";
import { getN8nKsiAgentConfigError } from "@/lib/n8n/config";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

type OperisAgentChatBody = {
  chatInput?: string;
  threadId?: string;
};

export async function POST(request: Request) {
  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const configError = getN8nKsiAgentConfigError();
  if (configError) {
    return Response.json({ error: configError }, { status: 503 });
  }

  let body: OperisAgentChatBody;
  try {
    body = (await request.json()) as OperisAgentChatBody;
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const chatInput = body.chatInput?.trim();
  const threadId = body.threadId?.trim();

  if (!chatInput) {
    return Response.json({ error: "chatInput is required." }, { status: 400 });
  }

  if (!threadId) {
    return Response.json({ error: "threadId is required." }, { status: 400 });
  }

  const sessionId = buildOperisKsiSessionId(user.id, threadId);
  const result = await invokeKsiAgent({
    chatInput,
    sessionId,
    userEmail: user.email ?? undefined,
  });

  if (!result.ok) {
    return Response.json({ error: result.error }, { status: 502 });
  }

  return Response.json({ output: result.output, sessionId });
}
