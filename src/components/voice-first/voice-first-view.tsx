"use client";

import { useCallback, useEffect, useRef } from "react";
import { AudioLines, Mic } from "lucide-react";
import { useOperisAgentChat } from "@/hooks/use-operis-agent-chat";
import { useOperisVoice } from "@/hooks/use-operis-voice";
import { useOpenWakeWord } from "@/hooks/use-open-wake-word";
import { cn } from "@/lib/utils";

export function VoiceFirstView() {
  const startingRef = useRef(false);
  const voiceRef = useRef<{ start: (mode?: "continuous" | "oneshot") => Promise<void> } | null>(
    null
  );
  const wakeRef = useRef<{ pause: () => Promise<void>; resume: () => Promise<void> } | null>(null);

  const { messages, addVoiceUserMessage, addVoiceAssistantMessage, getThreadId } =
    useOperisAgentChat();

  const resumeWake = useCallback(() => {
    window.setTimeout(() => {
      void wakeRef.current?.resume();
    }, 500);
  }, []);

  const beginConversation = useCallback(async () => {
    if (startingRef.current) return;
    startingRef.current = true;
    try {
      await wakeRef.current?.pause();
      await voiceRef.current?.start("continuous");
    } catch {
      resumeWake();
    } finally {
      startingRef.current = false;
    }
  }, [resumeWake]);

  const wake = useOpenWakeWord({
    onDetected: () => {
      void beginConversation();
    },
    autoResumeAfterDetect: false,
  });

  const voice = useOperisVoice({
    threadId: getThreadId(),
    onUserMessage: addVoiceUserMessage,
    onAssistantReply: addVoiceAssistantMessage,
    onTurnComplete: resumeWake,
  });

  voiceRef.current = { start: voice.start };
  wakeRef.current = { pause: wake.pause, resume: wake.resume };

  useEffect(() => {
    void wake.start();
    return () => {
      void wake.stop();
    };
    // Start Hey Jarvis once on this page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleOrb = useCallback(() => {
    if (voice.isActive) {
      voice.stop();
      resumeWake();
      return;
    }
    void beginConversation();
  }, [beginConversation, resumeWake, voice]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && voice.isActive) {
        voice.stop();
        resumeWake();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [resumeWake, voice]);

  const lastUser = [...messages].reverse().find((m) => m.role === "user");
  const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant");
  const isListening = voice.isActive && (voice.status === "listening" || voice.status === "connecting");
  const isSpeaking = voice.status === "speaking";
  const isThinking = voice.status === "thinking" || voice.status === "transcribing";
  const wakeReady = wake.status === "listening" || wake.status === "paused" || wake.status === "detected";

  const statusLine = voice.error
    ? voice.error
    : wake.error && !voice.isActive
      ? wake.error
      : isThinking
        ? "Processing…"
        : isSpeaking
          ? "Operis is speaking"
          : isListening
            ? "Listening for your command"
            : wake.status === "detected"
              ? "Hey Jarvis detected"
              : wake.status === "listening"
                ? "Listening for Hey Jarvis"
                : wake.status === "paused"
                  ? "Wake word paused"
                  : wake.status === "starting"
                    ? "Starting Hey Jarvis…"
                    : "Tap the microphone to talk";

  return (
    <div className="relative min-h-[calc(100dvh-4rem)] overflow-hidden bg-[#020617] text-white">
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-70"
        style={{ backgroundImage: "url(/voice/or-theatre.jpg)" }}
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#020617] via-[#020617]/90 to-[#020617]/25"
        aria-hidden
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#020617] via-transparent to-[#020617]/70"
        aria-hidden
      />

      <div className="relative z-10 flex min-h-[calc(100dvh-4rem)] flex-col items-center px-6 pb-10 pt-8 md:pt-12">
        <div className="text-center">
          <p className="flex items-center justify-center gap-2 text-[11px] font-semibold uppercase tracking-[0.35em] text-sky-300">
            <AudioLines className="h-4 w-4 text-cyan-300" />
            Voice first
          </p>
          <h1 className="mt-3 bg-gradient-to-r from-cyan-200 via-white to-violet-200 bg-clip-text text-5xl font-semibold tracking-tight text-transparent md:text-6xl">
            Operis
          </h1>
          <p className="mt-4 text-xl font-medium text-white md:text-2xl">
            Your AI Assistant for the Operating Room
          </p>
          <p className="mt-2 text-sm text-slate-300 md:text-base">
            Hands-free access to information, reports, equipment knowledge and more.
          </p>
        </div>

        <div className="relative mt-12 flex flex-1 flex-col items-center justify-center">
          <SoundWave className="pointer-events-none absolute inset-x-[-40%] top-1/2 h-40 -translate-y-1/2 opacity-80" />

          <button
            type="button"
            onClick={handleOrb}
            disabled={voice.status === "connecting"}
            aria-label={voice.isActive ? "Stop voice conversation" : "Start talking to Operis"}
            className="group relative flex h-44 w-44 items-center justify-center rounded-full md:h-52 md:w-52"
          >
            <span
              className={cn(
                "absolute -inset-6 rounded-full bg-cyan-400/20 blur-2xl",
                (isListening || wakeReady) && "animate-pulse"
              )}
            />
            <span
              className={cn(
                "absolute inset-0 rounded-full bg-gradient-to-br from-cyan-300 via-sky-500 to-violet-600 shadow-[0_0_60px_rgba(56,189,248,0.55)]",
                isListening && "scale-105"
              )}
            />
            <span className="absolute inset-[10px] rounded-full bg-[#041830]" />
            <span className="absolute inset-[18px] rounded-full bg-gradient-to-br from-cyan-400/30 to-violet-500/20" />
            <Mic className="relative h-14 w-14 text-white drop-shadow-lg md:h-16 md:w-16" />
          </button>

          <button
            type="button"
            onClick={handleOrb}
            className="mt-10 rounded-full border border-cyan-300/40 bg-[#0b1c3a]/80 px-6 py-2.5 text-sm text-cyan-50 shadow-[0_0_24px_rgba(34,211,238,0.2)] backdrop-blur"
          >
            {voice.isActive
              ? "Tap to stop · or press Escape"
              : "Say “Hey Jarvis” or tap the microphone"}
          </button>

          <p
            className={cn(
              "mt-4 flex items-center gap-2 text-sm",
              voice.error || wake.error ? "text-red-300" : "text-emerald-400"
            )}
          >
            <span
              className={cn(
                "h-2 w-2 rounded-full",
                voice.error || wake.error ? "bg-red-400" : "bg-emerald-400"
              )}
            />
            {statusLine}
          </p>
        </div>

        {lastUser || lastAssistant ? (
          <div className="mt-8 w-full max-w-xl space-y-3 rounded-2xl border border-white/10 bg-slate-950/60 p-5 backdrop-blur">
            {lastUser ? (
              <div>
                <p className="text-[11px] uppercase tracking-wide text-slate-400">You said</p>
                <p className="mt-1 text-sm text-slate-100">{lastUser.content}</p>
              </div>
            ) : null}
            {lastAssistant ? (
              <div>
                <p className="text-[11px] uppercase tracking-wide text-slate-400">Operis</p>
                <p className="mt-1 text-sm text-white">{lastAssistant.content}</p>
              </div>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function SoundWave({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 800 160" fill="none" aria-hidden>
      <path
        d="M0 90 C 80 90, 80 40, 160 80 S 240 140, 320 80 S 480 20, 560 90 S 720 150, 800 80"
        stroke="url(#voiceWave)"
        strokeWidth="2"
        strokeDasharray="3 7"
        opacity="0.9"
      />
      <path
        d="M0 80 C 90 80, 90 130, 180 90 S 280 20, 380 90 S 520 150, 640 80 S 740 40, 800 90"
        stroke="url(#voiceWave2)"
        strokeWidth="2"
        strokeDasharray="2 8"
        opacity="0.7"
      />
      <defs>
        <linearGradient id="voiceWave" x1="0" y1="0" x2="800" y2="0">
          <stop stopColor="#22d3ee" />
          <stop offset="0.5" stopColor="#818cf8" />
          <stop offset="1" stopColor="#a78bfa" />
        </linearGradient>
        <linearGradient id="voiceWave2" x1="0" y1="0" x2="800" y2="0">
          <stop stopColor="#38bdf8" />
          <stop offset="1" stopColor="#c084fc" />
        </linearGradient>
      </defs>
    </svg>
  );
}
