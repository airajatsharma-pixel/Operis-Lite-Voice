/** KSI OR AI Agent — n8n webhook used by the Voice-First assistant */
export function getN8nKsiAgentWebhookUrl(): string | null {
  const value = process.env.N8N_KSI_AGENT_WEBHOOK_URL?.trim();
  if (!value) return null;
  if (value.includes("your-n8n-host")) return null;
  return value;
}

export function getN8nWebhookSecret(): string | null {
  const value = process.env.N8N_WEBHOOK_SECRET?.trim();
  if (!value || value === "your-shared-secret" || /^your[-_]/i.test(value)) return null;
  return value;
}

export function isN8nKsiAgentConfigured(): boolean {
  return Boolean(getN8nKsiAgentWebhookUrl());
}

export function getN8nKsiAgentConfigError(): string | null {
  if (!getN8nKsiAgentWebhookUrl()) {
    return "KSI Agent webhook is not configured. Set N8N_KSI_AGENT_WEBHOOK_URL in .env.local to your real n8n URL (not your-n8n-host).";
  }
  return null;
}

export function shouldSkipNgrokBrowserWarning(url: string): boolean {
  return url.includes("ngrok-free.dev") || url.includes("ngrok.io");
}
