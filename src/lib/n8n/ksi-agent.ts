import {
  getN8nKsiAgentWebhookUrl,
  getN8nWebhookSecret,
  shouldSkipNgrokBrowserWarning,
} from "@/lib/n8n/config";

export type KsiAgentPayload = {
  chatInput: string;
  sessionId: string;
  userEmail?: string;
};

export type KsiAgentInvokeResult =
  | { ok: true; output: string }
  | { ok: false; error: string };

const OUTPUT_KEYS = ["output", "text", "message", "response", "answer", "reply"] as const;

export function buildOperisKsiSessionId(userId: string, threadId: string): string {
  return `operis-${userId}-${threadId}`;
}

export function buildKsiAgentPayload({
  chatInput,
  sessionId,
  userEmail,
}: KsiAgentPayload): Record<string, unknown> {
  return {
    chatInput: chatInput.trim(),
    sessionId,
    ...(userEmail ? { userEmail } : {}),
  };
}

function isOfflineTunnelHtml(text: string): boolean {
  const head = text.trim().slice(0, 400).toLowerCase();
  return (
    head.includes("err_ngrok") ||
    head.includes("ngrok-free.dev") ||
    head.startsWith("<!doctype") ||
    head.startsWith("<html")
  );
}

const NGROK_OFFLINE_MESSAGE =
  "n8n is unreachable (ngrok tunnel is offline). Start ngrok / your n8n workflow, then try again.";

function tryParseJsonString(value: string): unknown | null {
  const trimmed = value.trim().replace(/^=+/, "");
  if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) {
    return null;
  }
  try {
    return JSON.parse(trimmed) as unknown;
  } catch {
    return null;
  }
}

export function extractKsiAgentOutput(body: unknown): string | null {
  if (typeof body === "string" && body.trim()) {
    const parsed = tryParseJsonString(body);
    if (parsed) {
      return extractKsiAgentOutput(parsed);
    }
    return body.trim().replace(/^=+/, "");
  }

  if (!body || typeof body !== "object") {
    return null;
  }

  const record = body as Record<string, unknown>;

  for (const key of OUTPUT_KEYS) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) {
      return value.trim();
    }
  }

  if (Array.isArray(body) && body.length > 0) {
    return extractKsiAgentOutput(body[0]);
  }

  const nested = record.data ?? record.json ?? record.result;
  if (nested && nested !== body) {
    return extractKsiAgentOutput(nested);
  }

  return null;
}

export async function invokeKsiAgent(
  payload: KsiAgentPayload
): Promise<KsiAgentInvokeResult> {
  const webhookUrl = getN8nKsiAgentWebhookUrl();
  if (!webhookUrl) {
    return {
      ok: false,
      error: "KSI Agent webhook is not configured. Set N8N_KSI_AGENT_WEBHOOK_URL in .env.local.",
    };
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };

  const secret = getN8nWebhookSecret();
  if (secret) {
    headers["X-Operis-Secret"] = secret;
  }

  if (shouldSkipNgrokBrowserWarning(webhookUrl)) {
    headers["ngrok-skip-browser-warning"] = "true";
  }

  try {
    const response = await fetch(webhookUrl, {
      method: "POST",
      headers,
      body: JSON.stringify(buildKsiAgentPayload(payload)),
    });

    const text = await response.text();
    if (text && isOfflineTunnelHtml(text)) {
      return { ok: false, error: NGROK_OFFLINE_MESSAGE };
    }
    let body: unknown = null;

    try {
      body = text ? JSON.parse(text) : null;
    } catch {
      body = text;
    }

    if (!response.ok) {
      const message =
        extractKsiAgentOutput(body) ??
        (typeof body === "object" &&
        body !== null &&
        "message" in body &&
        typeof (body as { message?: string }).message === "string"
          ? (body as { message: string }).message
          : null) ??
        text ??
        `n8n returned HTTP ${response.status}.`;

      return { ok: false, error: message };
    }

    if (
      body &&
      typeof body === "object" &&
      "code" in body &&
      (body as { code?: number }).code === 404
    ) {
      const bodyWithMessage = body as { message?: string };

      const message =
        typeof bodyWithMessage.message === "string"
        ? bodyWithMessage.message
        : "n8n webhook is not registered. Publish the KSI Agent workflow.";
      return { ok: false, error: message };
    }

    const output = extractKsiAgentOutput(body);
    if (!output) {
      return {
        ok: false,
        error:
          "KSI Agent returned an empty response. Check the Respond to Webhook node returns { output: \"...\" }.",
      };
    }

    return { ok: true, output };
  } catch (err) {
    const raw = err instanceof Error ? err.message : "Failed to reach KSI Agent.";
    const message =
      /fetch failed|enotfound|econnrefused|network/i.test(raw)
        ? "Cannot reach the n8n KSI Agent. Check N8N_KSI_AGENT_WEBHOOK_URL is your live webhook (ngrok or n8n host) and the workflow is published."
        : raw;
    return { ok: false, error: message };
  }
}
