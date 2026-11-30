export async function sendOperisAgentMessage(
  chatInput: string,
  threadId: string
): Promise<string> {
  const res = await fetch("/api/ai/operis-agent/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ chatInput, threadId }),
  });

  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error ?? "Failed to reach Operis Assistant.");
  }

  const data = (await res.json()) as { output?: string };
  const output = data.output?.trim();
  if (!output) {
    throw new Error("Operis Assistant returned an empty response.");
  }

  return output;
}

export type OperisAgentVoiceResult = {
  transcript: string;
  output: string;
  audioBlob: Blob;
  spokenText?: string;
};

function base64ToBlob(base64: string, mimeType: string): Blob {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

/** Single round-trip: transcribe → n8n agent → TTS. */
export async function sendOperisAgentVoice(
  audio: Blob,
  threadId: string
): Promise<OperisAgentVoiceResult> {
  const formData = new FormData();
  formData.append("audio", audio, "recording.webm");
  formData.append("threadId", threadId);

  const res = await fetch("/api/ai/operis-agent/voice", {
    method: "POST",
    body: formData,
  });

  if (!res.ok) {
    const body = (await res.json().catch(() => ({}))) as { error?: string };
    throw new Error(body.error ?? "Failed to process voice message.");
  }

  const data = (await res.json()) as {
    transcript?: string;
    output?: string;
    audioBase64?: string;
    spokenText?: string;
  };

  const transcript = data.transcript?.trim();
  const output = data.output?.trim();
  const audioBase64 = data.audioBase64;

  if (!transcript || !output || !audioBase64) {
    throw new Error("Voice response was incomplete.");
  }

  return {
    transcript,
    output,
    audioBlob: base64ToBlob(audioBase64, "audio/mpeg"),
    spokenText: data.spokenText,
  };
}
