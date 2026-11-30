/** Experimental openWakeWord (browser ONNX). Isolated from Picovoice. */

export const OPEN_WAKE_WORD_ENGINE_ID = "openwakeword" as const;

export const OPEN_WAKE_WORD_MODELS_BASE_URL = "/openwakeword/models/";
export const OPEN_WAKE_WORD_ORT_WASM_PATH = "/openwakeword/ort/";
export const OPEN_WAKE_WORD_WORKLET_URL = "/openwakeword/mic-worklet.js";

/** Pretrained demo model. The Voice-First page listens for Hey Jarvis. */
export const OPEN_WAKE_WORD_MODEL_ID = "hey_jarvis";
export const OPEN_WAKE_WORD_DEMO_LABEL = "Hey Jarvis";
export const OPEN_WAKE_WORD_DISPLAY_LABEL = "Hey Jarvis (demo)";

export const OPEN_WAKE_WORD_THRESHOLD = 0.4;
export const OPEN_WAKE_WORD_DETECT_COOLDOWN_MS = 2500;

export const WAKE_ENGINE_STORAGE_KEY = "operis.wakeWordEngine";

export type WakeWordEngineId = "picovoice" | "openwakeword";
