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
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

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
  const supabase = createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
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

  if (!audioEntry || typeof audioEntry === "string") {
    return Response.json({ error: "Audio file is required." }, { status: 400 });
  }

  const audio = audioEntry as Blob;
  if (audio.size === 0) {
    return Response.json({ error: "Audio file is empty." }, { status: 400 });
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

    const sessionId = buildOperisKsiSessionId(user.id, threadId);
    const agentResult = await invokeKsiAgent({
      chatInput: transcript,
      sessionId,
      userEmail: user.email ?? undefined,
    });

    if (!agentResult.ok) {
      return Response.json({ error: agentResult.error }, { status: 502 });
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
    const message = err instanceof Error ? err.message : "Voice request failed.";
    return Response.json({ error: message }, { status: 500 });
  }
}
