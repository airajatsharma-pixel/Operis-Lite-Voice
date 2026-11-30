"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  WAKE_WORD_KEYWORD_PUBLIC_PATH,
  WAKE_WORD_LABEL,
  WAKE_WORD_MODEL_PUBLIC_PATH,
  WAKE_WORD_SENSITIVITY,
} from "@/lib/wake-word/config";

export type WakeWordStatus =
  | "idle"
  | "starting"
  | "listening"
  | "paused"
  | "detected"
  | "error";

export type WakeWordDetection = {
  id: string;
  label: string;
  detectedAt: string;
};

interface UseWakeWordOptions {
  onDetected?: (label: string) => void;
  /** Lab default: return to listening after a short highlight. Assistant should set false. */
  autoResumeAfterDetect?: boolean;
}

type PorcupineHandle = {
  release: () => Promise<void>;
  terminate: () => void;
};

type VoiceProcessorApi = {
  subscribe: (engine: PorcupineHandle) => Promise<void>;
  unsubscribe: (engine: PorcupineHandle) => Promise<void>;
};

function browserSupportError(): string | null {
  if (typeof window === "undefined") {
    return "Wake-word detection only runs in the browser.";
  }
  if (typeof WebAssembly === "undefined") {
    return "This browser does not support WebAssembly, which Porcupine requires.";
  }
  if (!window.AudioContext && !(window as Window & { webkitAudioContext?: unknown }).webkitAudioContext) {
    return "This browser does not support the Web Audio API.";
  }
  if (!navigator.mediaDevices?.getUserMedia) {
    return "Microphone access is not available. Use Chrome, Edge, or Firefox on HTTPS or localhost.";
  }
  return null;
}

function mapStartError(err: unknown): string {
  const message = err instanceof Error ? err.message : String(err ?? "");
  const lower = message.toLowerCase();

  if (
    lower.includes("permission") ||
    lower.includes("not allowed") ||
    lower.includes("denied") ||
    (err instanceof DOMException && err.name === "NotAllowedError")
  ) {
    return "Microphone access was blocked. Allow the microphone for this site, then tap Start listening.";
  }
  if (err instanceof DOMException && err.name === "NotFoundError") {
    return "No microphone was found. Connect a mic and try again.";
  }
  if (lower.includes("not configured") || lower.includes("add picovoice_access_key")) {
    return "Picovoice AccessKey is missing. Add PICOVOICE_ACCESS_KEY to .env.local, then restart npm run dev.";
  }
  if (lower.includes("accesskey") || lower.includes("access key")) {
    return `${message} Allow http://localhost:3000 for this key in Picovoice Console, then restart the dev server.`;
  }
  if (
    lower.includes("failed to fetch") ||
    lower.includes("404") ||
    lower.includes("network") ||
    lower.includes("load")
  ) {
    return `Could not load the wake-word model. Confirm ${WAKE_WORD_KEYWORD_PUBLIC_PATH} and ${WAKE_WORD_MODEL_PUBLIC_PATH} are present.`;
  }
  return message || "Failed to start wake-word detection.";
}

export function useWakeWord({
  onDetected,
  autoResumeAfterDetect = true,
}: UseWakeWordOptions = {}) {
  const [status, setStatus] = useState<WakeWordStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [detections, setDetections] = useState<WakeWordDetection[]>([]);
  const [lastLabel, setLastLabel] = useState<string | null>(null);

  const porcupineRef = useRef<PorcupineHandle | null>(null);
  const subscribedRef = useRef(false);
  const startingRef = useRef(false);
  const detectedResetRef = useRef<number | null>(null);
  const webVoiceProcessorRef = useRef<VoiceProcessorApi | null>(null);
  const onDetectedRef = useRef(onDetected);
  const autoResumeRef = useRef(autoResumeAfterDetect);
  onDetectedRef.current = onDetected;
  autoResumeRef.current = autoResumeAfterDetect;

  const clearDetectedTimer = useCallback(() => {
    if (detectedResetRef.current !== null) {
      window.clearTimeout(detectedResetRef.current);
      detectedResetRef.current = null;
    }
  }, []);

  const handleDetection = useCallback(
    (label: string) => {
      const detection: WakeWordDetection = {
        id: crypto.randomUUID(),
        label,
        detectedAt: new Date().toISOString(),
      };
      setLastLabel(label);
      setDetections((prev) => [detection, ...prev].slice(0, 8));
      setStatus("detected");
      clearDetectedTimer();
      if (autoResumeRef.current) {
        detectedResetRef.current = window.setTimeout(() => {
          setStatus((current) => (current === "detected" ? "listening" : current));
        }, 3500);
      }
      onDetectedRef.current?.(label);
    },
    [clearDetectedTimer]
  );

  const stop = useCallback(async () => {
    clearDetectedTimer();
    const engine = porcupineRef.current;
    const processor = webVoiceProcessorRef.current;

    if (engine && processor && subscribedRef.current) {
      try {
        await processor.unsubscribe(engine);
      } catch {
        // Engine may already be released.
      }
      subscribedRef.current = false;
    }

    if (engine) {
      try {
        await engine.release();
      } catch {
        // ignore
      }
      try {
        engine.terminate?.();
      } catch {
        // ignore
      }
    }

    porcupineRef.current = null;
    startingRef.current = false;
    setStatus("idle");
    setError(null);
  }, [clearDetectedTimer]);

  const start = useCallback(async () => {
    if (startingRef.current || porcupineRef.current) return;

    setError(null);
    setLastLabel(null);
    const supportError = browserSupportError();
    if (supportError) {
      setError(supportError);
      setStatus("error");
      return;
    }

    startingRef.current = true;
    setStatus("starting");

    try {
      const keyResponse = await fetch("/api/ai/wake-word/access-key");
      const keyBody = (await keyResponse.json().catch(() => ({}))) as {
        accessKey?: string;
        error?: string;
      };

      if (!keyResponse.ok || !keyBody.accessKey) {
        throw new Error(keyBody.error ?? "Could not load the Picovoice AccessKey.");
      }

      await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      }).then((stream) => {
        for (const track of stream.getTracks()) {
          track.stop();
        }
      });

      const [{ PorcupineWorker }, { WebVoiceProcessor }] = await Promise.all([
        import("@picovoice/porcupine-web"),
        import("@picovoice/web-voice-processor"),
      ]);

      const porcupine = await PorcupineWorker.create(
        keyBody.accessKey,
        [
        {
          publicPath: WAKE_WORD_KEYWORD_PUBLIC_PATH,
          label: WAKE_WORD_LABEL,
          sensitivity: WAKE_WORD_SENSITIVITY,
          forceWrite: true,
          version: 1,
        },
      ],
      (detection) => {
        handleDetection(detection.label || WAKE_WORD_LABEL);
      },
      {
        publicPath: WAKE_WORD_MODEL_PUBLIC_PATH,
        forceWrite: true,
        version: 1,
      },
        {
          processErrorCallback: (processError) => {
            const message =
              processError instanceof Error
                ? processError.message
                : "Wake-word processing failed.";
            setError(message);
            setStatus("error");
          },
        }
      );

      porcupineRef.current = porcupine;
      webVoiceProcessorRef.current = WebVoiceProcessor as unknown as VoiceProcessorApi;
      await WebVoiceProcessor.subscribe(porcupine);
      subscribedRef.current = true;
      startingRef.current = false;
      setStatus("listening");
    } catch (err) {
      startingRef.current = false;
      await stop();
      setError(mapStartError(err));
      setStatus("error");
    }
  }, [handleDetection, stop]);

  const pause = useCallback(async () => {
    const engine = porcupineRef.current;
    const processor = webVoiceProcessorRef.current;
    if (!engine || !processor || !subscribedRef.current) return;

    clearDetectedTimer();
    try {
      await processor.unsubscribe(engine);
      subscribedRef.current = false;
      setStatus("paused");
    } catch (err) {
      setError(mapStartError(err));
      setStatus("error");
    }
  }, [clearDetectedTimer]);

  const resume = useCallback(async () => {
    const engine = porcupineRef.current;
    const processor = webVoiceProcessorRef.current;
    if (!engine || !processor || subscribedRef.current) return;

    setError(null);
    try {
      await processor.subscribe(engine);
      subscribedRef.current = true;
      setStatus("listening");
    } catch (err) {
      setError(mapStartError(err));
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    return () => {
      void stop();
    };
  }, [stop]);

  return {
    status,
    error,
    detections,
    lastLabel,
    start,
    stop,
    pause,
    resume,
    isSessionActive: status === "starting" || status === "listening" || status === "paused" || status === "detected",
  };
}
