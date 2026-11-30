export function getOpenAiApiKey(): string | null {
  const value = process.env.OPENAI_API_KEY?.trim();
  if (!value || value === "sk-your-key-here" || value.startsWith("sk-your")) return null;
  return value;
}

export function getOpenAiModel(): string {
  return process.env.OPENAI_MODEL?.trim() || "gpt-4o-mini";
}

export function getOpenAiConfigError(): string | null {
  if (!getOpenAiApiKey()) {
    return "OpenAI is not configured. Set OPENAI_API_KEY in .env.local and restart the dev server.";
  }
  return null;
}

export function getWhisperModel(): string {
  return process.env.OPENAI_WHISPER_MODEL?.trim() || "whisper-1";
}

export function getTtsModel(): string {
  return process.env.OPENAI_TTS_MODEL?.trim() || "tts-1";
}

export type OpenAiTtsVoice =
  | "alloy"
  | "ash"
  | "ballad"
  | "coral"
  | "echo"
  | "fable"
  | "nova"
  | "onyx"
  | "sage"
  | "shimmer";

const TTS_VOICES: OpenAiTtsVoice[] = [
  "alloy",
  "ash",
  "ballad",
  "coral",
  "echo",
  "fable",
  "nova",
  "onyx",
  "sage",
  "shimmer",
];

export function getTtsVoice(): OpenAiTtsVoice {
  const value = process.env.OPENAI_TTS_VOICE?.trim().toLowerCase();
  if (value && TTS_VOICES.includes(value as OpenAiTtsVoice)) {
    return value as OpenAiTtsVoice;
  }
  return "alloy";
}

/** Whisper API file upload limit */
export const WHISPER_MAX_BYTES = 25 * 1024 * 1024;

const REALTIME_MODEL_FALLBACKS = [
  "gpt-realtime-2",
  "gpt-realtime-1.5",
  "gpt-realtime-mini",
] as const;

export function getRealtimeModel(): string {
  return process.env.OPENAI_REALTIME_MODEL?.trim() || REALTIME_MODEL_FALLBACKS[0];
}

export function getRealtimeModelCandidates(): string[] {
  const preferred = process.env.OPENAI_REALTIME_MODEL?.trim();
  const candidates = preferred
    ? [preferred, ...REALTIME_MODEL_FALLBACKS]
    : [...REALTIME_MODEL_FALLBACKS];
  return Array.from(new Set(candidates));
}

export type OpenAiRealtimeVoice =
  | "alloy"
  | "ash"
  | "ballad"
  | "coral"
  | "echo"
  | "fable"
  | "nova"
  | "onyx"
  | "sage"
  | "shimmer"
  | "verse"
  | "marin";

const REALTIME_VOICES: OpenAiRealtimeVoice[] = [
  "alloy",
  "ash",
  "ballad",
  "coral",
  "echo",
  "fable",
  "nova",
  "onyx",
  "sage",
  "shimmer",
  "verse",
  "marin",
];

export function getRealtimeVoice(): OpenAiRealtimeVoice {
  const value = process.env.OPENAI_REALTIME_VOICE?.trim().toLowerCase();
  if (value && REALTIME_VOICES.includes(value as OpenAiRealtimeVoice)) {
    return value as OpenAiRealtimeVoice;
  }
  return "alloy";
}
