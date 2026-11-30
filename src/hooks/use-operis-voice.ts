"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { VoiceOverlayStatus } from "@/components/ai-chat/voice-mode-overlay";
import { sendOperisAgentVoice } from "@/services/operis-agent";

/** Wait this long after the last loud frame before ending a turn (pauses mid-question). */
const SILENCE_MS = 2500;
/** Treat quieter speech as still talking so sentence tails are not cut off. */
const SPEECH_THRESHOLD = 0.012;
/** Do not end a turn until the recording has lasted at least this long. */
const MIN_RECORDING_MS = 2000;
const MAX_RECORDING_MS = 30_000;
const RECORDER_TIMESLICE_MS = 200;

export type OperisVoiceMode = "continuous" | "oneshot";

interface UseOperisVoiceOptions {
  threadId: string;
  onUserMessage: (text: string) => void;
  onAssistantReply: (text: string) => void;
  /** After one command + spoken reply, stop (used after Hey Operis). */
  onTurnComplete?: () => void;
}

function computeRms(analyser: AnalyserNode): number {
  const data = new Uint8Array(analyser.fftSize);
  analyser.getByteTimeDomainData(data);
  let sum = 0;
  for (let i = 0; i < data.length; i++) {
    const sample = (data[i] - 128) / 128;
    sum += sample * sample;
  }
  return Math.sqrt(sum / data.length);
}

function pickRecorderMimeType(): string | undefined {
  if (typeof MediaRecorder === "undefined") return undefined;
  const types = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4"];
  return types.find((type) => MediaRecorder.isTypeSupported(type));
}

export function useOperisVoice({
  threadId,
  onUserMessage,
  onAssistantReply,
  onTurnComplete,
}: UseOperisVoiceOptions) {
  const [status, setStatus] = useState<VoiceOverlayStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [lastTranscript, setLastTranscript] = useState<string | null>(null);
  const [lastReply, setLastReply] = useState<string | null>(null);
  const [isActive, setIsActive] = useState(false);
  const [micLevel, setMicLevel] = useState(0);

  const activeRef = useRef(false);
  const streamRef = useRef<MediaStream | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const speechStartedAtRef = useRef<number | null>(null);
  const lastSpeechAtRef = useRef<number>(0);
  const isRecordingRef = useRef(false);
  const processingRef = useRef(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const onUserMessageRef = useRef(onUserMessage);
  const onAssistantReplyRef = useRef(onAssistantReply);
  const onTurnCompleteRef = useRef(onTurnComplete);
  const threadIdRef = useRef(threadId);
  const modeRef = useRef<OperisVoiceMode>("continuous");

  onUserMessageRef.current = onUserMessage;
  onAssistantReplyRef.current = onAssistantReply;
  onTurnCompleteRef.current = onTurnComplete;

  useEffect(() => {
    threadIdRef.current = threadId;
  }, [threadId]);

  const stopMicMonitor = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioContextRef.current) {
      void audioContextRef.current.close();
      audioContextRef.current = null;
    }
    analyserRef.current = null;
    setMicLevel(0);
  }, []);

  const stopStream = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
    recorderRef.current = null;

    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
  }, []);

  const cleanup = useCallback(() => {
    stopMicMonitor();
    stopStream();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = "";
      audioRef.current = null;
    }
    chunksRef.current = [];
    isRecordingRef.current = false;
    processingRef.current = false;
    speechStartedAtRef.current = null;
  }, [stopMicMonitor, stopStream]);

  const playAudioBlob = useCallback(async (blob: Blob) => {
    const url = URL.createObjectURL(blob);
    const audio = new Audio(url);
    audioRef.current = audio;

    await new Promise<void>((resolve, reject) => {
      audio.onended = () => {
        URL.revokeObjectURL(url);
        resolve();
      };
      audio.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error("Failed to play assistant audio."));
      };
      void audio.play().catch(reject);
    });
  }, []);

  const processRecording = useCallback(async () => {
    if (processingRef.current || !activeRef.current) return;
    processingRef.current = true;

    const blob = new Blob(chunksRef.current, { type: "audio/webm" });
    chunksRef.current = [];
    isRecordingRef.current = false;

    if (blob.size < 800) {
      processingRef.current = false;
      if (activeRef.current) {
        setStatus("listening");
      }
      return;
    }

    try {
      setStatus("thinking");

      const result = await sendOperisAgentVoice(blob, threadIdRef.current);

      setLastTranscript(result.transcript);
      onUserMessageRef.current(result.transcript);

      setLastReply(result.output);
      onAssistantReplyRef.current(result.output);

      setStatus("speaking");
      await playAudioBlob(result.audioBlob);

      processingRef.current = false;
      if (modeRef.current === "oneshot") {
        activeRef.current = false;
        cleanup();
        setIsActive(false);
        setStatus("idle");
        onTurnCompleteRef.current?.();
        return;
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Voice session failed.";
      setError(message);
      setStatus("error");
      processingRef.current = false;
      return;
    }

    processingRef.current = false;
    if (activeRef.current) {
      setStatus("listening");
    }
  }, [cleanup, playAudioBlob]);

  const startRecording = useCallback(() => {
    const stream = streamRef.current;
    if (!stream || isRecordingRef.current) return;

    chunksRef.current = [];
    const mimeType = pickRecorderMimeType();
    const recorder = mimeType
      ? new MediaRecorder(stream, { mimeType })
      : new MediaRecorder(stream);
    recorderRef.current = recorder;

    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        chunksRef.current.push(event.data);
      }
    };

    recorder.onstop = () => {
      void processRecording();
    };

    recorder.start(RECORDER_TIMESLICE_MS);
    isRecordingRef.current = true;
    speechStartedAtRef.current = Date.now();
    lastSpeechAtRef.current = Date.now();
  }, [processRecording]);

  const stopRecording = useCallback(() => {
    if (!isRecordingRef.current || !recorderRef.current) return;
    if (recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
  }, []);

  const monitorMic = useCallback(() => {
    if (!analyserRef.current || !activeRef.current) return;

    const rms = computeRms(analyserRef.current);
    setMicLevel(Math.min(100, Math.round(rms * 400)));
    const now = Date.now();

    if (rms >= SPEECH_THRESHOLD) {
      lastSpeechAtRef.current = now;
      if (!isRecordingRef.current && !processingRef.current) {
        startRecording();
      }
    } else if (isRecordingRef.current && !processingRef.current) {
      const recordingMs = speechStartedAtRef.current
        ? now - speechStartedAtRef.current
        : 0;
      const silentFor = now - lastSpeechAtRef.current;

      if (recordingMs >= MAX_RECORDING_MS) {
        stopRecording();
      } else if (silentFor >= SILENCE_MS && recordingMs >= MIN_RECORDING_MS) {
        stopRecording();
      }
    }

    rafRef.current = requestAnimationFrame(monitorMic);
  }, [startRecording, stopRecording]);

  const start = useCallback(async (mode: OperisVoiceMode = "continuous") => {
    if (activeRef.current) return;

    modeRef.current = mode;
    setError(null);
    setLastTranscript(null);
    setLastReply(null);
    setStatus("connecting");
    activeRef.current = true;

    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error("Microphone is not supported in this browser.");
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;

      const audioContext = new AudioContext();
      const analyser = audioContext.createAnalyser();
      analyser.fftSize = 2048;
      const source = audioContext.createMediaStreamSource(stream);
      source.connect(analyser);
      audioContextRef.current = audioContext;
      analyserRef.current = analyser;

      setIsActive(true);
      setStatus("listening");
      rafRef.current = requestAnimationFrame(monitorMic);
    } catch (err) {
      cleanup();
      activeRef.current = false;
      const message =
        err instanceof Error ? err.message : "Failed to start voice mode.";
      setError(message);
      setStatus("error");
      setIsActive(true);
    }
  }, [cleanup, monitorMic]);

  const stop = useCallback(() => {
    activeRef.current = false;
    cleanup();
    setIsActive(false);
    setStatus("idle");
    setError(null);
  }, [cleanup]);

  const retry = useCallback(() => {
    const mode = modeRef.current;
    stop();
    void start(mode);
  }, [start, stop]);

  useEffect(() => {
    return () => {
      activeRef.current = false;
      cleanup();
    };
  }, [cleanup]);

  return {
    status,
    error,
    lastTranscript,
    lastReply,
    isActive,
    micLevel,
    start,
    stop,
    retry,
  };
}
