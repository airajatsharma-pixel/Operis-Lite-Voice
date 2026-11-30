import OpenAI from "openai";
import { toFile } from "openai/uploads";
import {
  getOpenAiApiKey,
  getOpenAiConfigError,
  getTtsModel,
  getTtsVoice,
  getWhisperModel,
  WHISPER_MAX_BYTES,
} from "@/lib/ai-chat/config";
import {
  buildOperisKsiSessionId,
  invokeKsiAgent,
} from "@/lib/n8n/ksi-agent";
import { getN8nKsiAgentConfigError } from "@/lib/n8n/config";
import { isOperisDemoMode } from "@/lib/demo/mode";
import {
  clientIp,
  isSameOriginRequest,
  rateLimit,
  redactSensitiveError,
  retryAfterSeconds,
} from "@/lib/demo/request-guard";
import { DEMO_SESSION } from "@/lib/demo/session";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

/** Public demo: reject large uploads that the 30s recorder cannot produce. */
const DEMO_AUDIO_MAX_BYTES = 1_500_000;
const DEMO_VOICE_LIMIT = 15;
const DEMO_VOICE_WINDOW_MS = 10 * 60 * 1000;

/** Slightly faster speech for Operis voice (OpenAI TTS speed: 0.25–4.0) */
const OPERIS_VOICE_TTS_SPEED = 1.1;

/** Cap TTS length so very long n8n replies don't add multi-second synthesis delay */
const MAX_VOICE_TTS_CHARS = 1200;

function truncateForTts(text: string): string {
  if (text.length <= MAX_VOICE_TTS_CHARS) return text;
  const cut = text.slice(0, MAX_VOICE_TTS_CHARS);
  const lastSpace = cut.lastIndexOf(" ");
  const trimmed = lastSpace > MAX_VOICE_TTS_CHARS * 0.7 ? cut.slice(0, lastSpace) : cut;
  return `${trimmed.trim()}…`;
}

export async function POST(request: Request) {
  const demoMode = isOperisDemoMode();
  let actorId: string;
  let actorEmail: string | undefined;

  if (demoMode) {
    if (!isSameOriginRequest(request)) {
      return Response.json(
        { error: "This demo only accepts requests from the Operis Voice page." },
        { status: 403 }
      );
    }

    const limited = rateLimit(`voice:${clientIp(request)}`, DEMO_VOICE_LIMIT, DEMO_VOICE_WINDOW_MS);
    const globalLimited = rateLimit("voice:global", 120, DEMO_VOICE_WINDOW_MS);
    if (!limited.ok || !globalLimited.ok) {
      const retryAfterSec = Math.max(retryAfterSeconds(limited), retryAfterSeconds(globalLimited));
      return Response.json(
        { error: "Demo limit reached. Please wait a few minutes and try again." },
        { status: 429, headers: { "Retry-After": String(retryAfterSec) } }
      );
    }

    actorId = DEMO_SESSION.id;
    actorEmail = DEMO_SESSION.email;
  } else {
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    actorId = user.id;
    actorEmail = user.email ?? undefined;
  }

  const openAiError = getOpenAiConfigError();
  if (openAiError) {
    return Response.json({ error: openAiError }, { status: 503 });
  }

  const n8nError = getN8nKsiAgentConfigError();
  if (n8nError) {
    return Response.json({ error: n8nError }, { status: 503 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return Response.json({ error: "Invalid form data." }, { status: 400 });
  }

  const audioEntry = formData.get("audio");
  const threadId = String(formData.get("threadId") ?? "").trim();

  if (!threadId) {
    return Response.json({ error: "threadId is required." }, { status: 400 });
  }

  if (demoMode && !/^[0-9a-f-]{8,64}$/i.test(threadId)) {
    return Response.json({ error: "threadId is invalid." }, { status: 400 });
  }

  if (!audioEntry || typeof audioEntry === "string") {
    return Response.json({ error: "Audio file is required." }, { status: 400 });
  }

  const audio = audioEntry as Blob;
  if (audio.size === 0) {
    return Response.json({ error: "Audio file is empty." }, { status: 400 });
  }

  if (demoMode && audio.size > DEMO_AUDIO_MAX_BYTES) {
    return Response.json({ error: "Audio file is too large for the demo." }, { status: 413 });
  }

  if (audio.size > WHISPER_MAX_BYTES) {
    return Response.json({ error: "Audio file exceeds 25 MB limit." }, { status: 413 });
  }

  const mimeType = audio.type || "audio/webm";
  const extension = mimeType.includes("mp4")
    ? "mp4"
    : mimeType.includes("mpeg") || mimeType.includes("mp3")
      ? "mp3"
      : mimeType.includes("wav")
        ? "wav"
        : "webm";

  try {
    const openai = new OpenAI({ apiKey: getOpenAiApiKey()! });
    const buffer = Buffer.from(await audio.arrayBuffer());
    const file = await toFile(buffer, `recording.${extension}`, { type: mimeType });

    const transcription = await openai.audio.transcriptions.create({
      model: getWhisperModel(),
      file,
      language: "en",
    });

    const transcript = transcription.text.trim();
    if (!transcript) {
      return Response.json({ error: "No speech detected." }, { status: 400 });
    }

    const sessionId = buildOperisKsiSessionId(actorId, threadId);
    const agentResult = await invokeKsiAgent({
      chatInput: demoMode ? transcript.slice(0, 2000) : transcript,
      sessionId,
      userEmail: actorEmail,
    });

    if (!agentResult.ok) {
      return Response.json(
        { error: demoMode ? redactSensitiveError(agentResult.error) : agentResult.error },
        { status: 502 }
      );
    }

    const output = agentResult.output;
    const ttsInput = truncateForTts(output);

    const speech = await openai.audio.speech.create({
      model: getTtsModel(),
      voice: getTtsVoice(),
      input: ttsInput,
      speed: OPERIS_VOICE_TTS_SPEED,
    });

    const audioBuffer = Buffer.from(await speech.arrayBuffer());

    return Response.json({
      transcript,
      output,
      audioBase64: audioBuffer.toString("base64"),
      spokenText: ttsInput !== output ? ttsInput : undefined,
    });
  } catch (err) {
    const raw = err instanceof Error ? err.message : "Voice request failed.";
    return Response.json(
      { error: demoMode ? redactSensitiveError(raw) : raw.replace(/sk-[a-zA-Z0-9_-]{4,}/g, "sk-[redacted]") },
      { status: 500 }
    );
  }
}
