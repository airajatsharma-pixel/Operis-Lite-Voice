export const WAKE_WORD_KEYWORD_PUBLIC_PATH =
  "/wake-word/Hey-Operis_en_wasm_v4_0_0.ppn";

export const WAKE_WORD_MODEL_PUBLIC_PATH = "/wake-word/porcupine_params.pv";

export const WAKE_WORD_LABEL = "Hey Operis";

/** 0–1. Higher = more detections, more false positives. */
export const WAKE_WORD_SENSITIVITY = 0.55;

export function getPicovoiceAccessKey(): string | null {
  const value = process.env.PICOVOICE_ACCESS_KEY?.trim();
  if (!value || value === "your_picovoice_access_key" || /^your[-_]/i.test(value)) return null;
  return value;
}

export function getPicovoiceAccessKeyError(): string | null {
  if (!getPicovoiceAccessKey()) {
    return "Picovoice AccessKey is not configured. Add PICOVOICE_ACCESS_KEY to .env.local (from console.picovoice.ai).";
  }
  return null;
}
