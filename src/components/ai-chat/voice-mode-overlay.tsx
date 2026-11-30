"use client";

import { useEffect } from "react";
import { Mic, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type VoiceOverlayStatus =
  | "idle"
  | "connecting"
  | "listening"
  | "transcribing"
  | "thinking"
  | "speaking"
  | "error";

interface VoiceModeOverlayProps {
  status: VoiceOverlayStatus;
  error: string | null;
  lastTranscript: string | null;
  lastReply: string | null;
  micLevel: number;
  onEnd: () => void;
  onRetry: () => void;
}

const STATUS_LABELS: Record<VoiceOverlayStatus, string> = {
  idle: "Starting…",
  connecting: "Connecting…",
  listening: "Listening…",
  transcribing: "Transcribing…",
  thinking: "Thinking…",
  speaking: "Speaking…",
  error: "Something went wrong",
};

export function VoiceModeOverlay({
  status,
  error,
  lastTranscript,
  lastReply,
  micLevel,
  onEnd,
  onRetry,
}: VoiceModeOverlayProps) {
  const isListening = status === "listening";
  const isConnecting = status === "connecting";
  const isActive = status !== "idle" && status !== "error";
  const micInactive = (isListening || isConnecting) && micLevel < 2;
  const isPermissionDenied =
    Boolean(error) &&
    /permission denied|not allowed|microphone access/i.test(error ?? "");

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onEnd();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onEnd]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 px-4 backdrop-blur-sm">
      <div className="relative w-full max-w-lg rounded-3xl bg-white p-8 shadow-2xl">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onEnd}
          className="absolute right-4 top-4 h-9 w-9 rounded-full text-slate-500 hover:bg-slate-100"
          aria-label="End voice mode"
        >
          <X className="h-5 w-5" />
        </Button>

        <div className="flex flex-col items-center pt-4">
          <div
            className={cn(
              "relative flex h-28 w-28 items-center justify-center rounded-full bg-slate-900 text-white transition-transform",
              (isListening || isConnecting) && "animate-pulse scale-105",
              isActive && !isListening && !isConnecting && "scale-100",
              status === "speaking" && "scale-110"
            )}
          >
            {(isListening || isConnecting) && (
              <span className="absolute inset-0 rounded-full bg-slate-900/30 animate-ping" />
            )}
            <Mic className="relative h-10 w-10" />
          </div>

          <p className="mt-6 text-lg font-medium text-slate-800">
            {error ?? STATUS_LABELS[status]}
          </p>
          <p className="mt-2 text-center text-sm text-slate-500">
            {isPermissionDenied
              ? "Microphone access is blocked. Allow the mic for this site, then tap Try again."
              : isConnecting
                ? "Starting live voice — speak naturally when connected."
                : isListening
                  ? "Speak your question. After Operis replies, keep talking. Tap Stop listening or press Escape when you are done."
                  : status === "speaking"
                    ? "Assistant is speaking. Talk anytime to interrupt."
                    : status === "error"
                      ? error
                      : "Preparing…"}
          </p>

          {isPermissionDenied ? (
            <div className="mt-4 w-full space-y-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-left text-xs text-slate-700">
              <p className="font-medium text-slate-800">Allow mic for localhost</p>
              <ol className="list-decimal space-y-2 pl-5">
                <li>
                  Open in Chrome:
                  <code className="mt-1 block break-all rounded bg-white px-2 py-1 text-[11px]">
                    chrome://settings/content/siteDetails?site=http%3A%2F%2Flocalhost%3A3000
                  </code>
                </li>
                <li>Set <strong>Microphone</strong> to <strong>Allow</strong></li>
                <li>Refresh this page and tap Try again</li>
              </ol>
            </div>
          ) : null}

          {(isListening || isConnecting) && !isPermissionDenied ? (
            <div className="mt-5 w-full max-w-xs">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Microphone level</span>
                <span>{micLevel}%</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200">
                <div
                  className={cn(
                    "h-full rounded-full transition-all duration-150",
                    micLevel > 2 ? "bg-emerald-500" : "bg-slate-400"
                  )}
                  style={{ width: `${Math.max(micLevel, 4)}%` }}
                />
              </div>
              {micInactive ? (
                <p className="mt-2 text-center text-xs text-amber-600">
                  Low mic signal. Check Windows input device and volume.
                </p>
              ) : null}
            </div>
          ) : null}

          {(lastTranscript || lastReply) && (
            <div className="mt-6 w-full space-y-3 rounded-2xl bg-slate-50 p-4 text-left">
              {lastTranscript ? (
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                    You
                  </p>
                  <p className="mt-1 text-sm text-slate-700">{lastTranscript}</p>
                </div>
              ) : null}
              {lastReply ? (
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                    Assistant
                  </p>
                  <p className="mt-1 text-sm text-slate-700 line-clamp-4">{lastReply}</p>
                </div>
              ) : null}
            </div>
          )}

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {status === "error" ? (
              <Button
                type="button"
                variant="default"
                onClick={onRetry}
                className="rounded-full bg-slate-900 px-6 hover:bg-slate-800"
              >
                Try again
              </Button>
            ) : null}
            <Button
              type="button"
              variant="default"
              onClick={onEnd}
              className="rounded-full bg-slate-900 px-6 hover:bg-slate-800"
            >
              Stop listening
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
