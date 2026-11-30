"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { WakeWordDetection, WakeWordStatus } from "@/hooks/use-wake-word";
import {
  OPEN_WAKE_WORD_DEMO_LABEL,
  OPEN_WAKE_WORD_DETECT_COOLDOWN_MS,
  OPEN_WAKE_WORD_DISPLAY_LABEL,
  OPEN_WAKE_WORD_MODEL_ID,
  OPEN_WAKE_WORD_MODELS_BASE_URL,
  OPEN_WAKE_WORD_ORT_WASM_PATH,
  OPEN_WAKE_WORD_THRESHOLD,
} from "@/lib/open-wake-word/config";

interface UseOpenWakeWordOptions {
  onDetected?: (label: string) => void;
  autoResumeAfterDetect?: boolean;
}

type OpenWakeWordHandle = {
  predict: (frame: Int16Array) => Promise<unknown>;
  reset: () => Promise<void>;
  onDetection: ((event: { label: string; score: number }) => void) | null;
};

const TARGET_RATE = 16000;
const FRAME = 1280;

const PCM_WORKLET_SOURCE = `
const TARGET_RATE = 16000;
const FRAME = 1280;
class PCMWorklet extends AudioWorkletProcessor {
  constructor() {
    super();
    this._ratio = sampleRate / TARGET_RATE;
    this._buf = new Int16Array(FRAME);
    this._n = 0;
    this._tail = new Float32Array(0);
    this._frac = 0;
  }
  process(inputs) {
    const channel = inputs[0] && inputs[0][0];
    if (!channel) return true;
    let data = channel;
    if (this._tail.length) {
      data = new Float32Array(this._tail.length + channel.length);
      data.set(this._tail, 0);
      data.set(channel, this._tail.length);
    }
    const ratio = this._ratio;
    let t = this._frac;
    while (Math.floor(t) + 1 < data.length) {
      const i = Math.floor(t);
      const frac = t - i;
      const s = data[i] + (data[i + 1] - data[i]) * frac;
      let v = Math.floor(32767 * s);
      if (v > 32767) v = 32767;
      else if (v < -32768) v = -32768;
      this._buf[this._n++] = v;
      if (this._n === FRAME) {
        this.port.postMessage(Array.from(this._buf));
        this._n = 0;
      }
      t += ratio;
    }
    const keepFrom = Math.floor(t);
    this._tail = data.slice(keepFrom);
    this._frac = t - keepFrom;
    return true;
  }
}
registerProcessor("pcm-worklet", PCMWorklet);
`;

function browserSupportError(): string | null {
  if (typeof window === "undefined") {
    return "Wake-word detection only runs in the browser.";
  }
  if (typeof WebAssembly === "undefined") {
    return "This browser does not support WebAssembly, which openWakeWord requires.";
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
  if (
    lower.includes("failed to fetch") ||
    lower.includes("404") ||
    lower.includes("onnx") ||
    lower.includes("load")
  ) {
    return `Could not load experimental openWakeWord models. Run npm run download:openwakeword-models, then restart npm run dev. ${message}`;
  }
  return message || "Failed to start experimental openWakeWord detection.";
}

function coerceInt16Pcm(data: unknown): Int16Array | null {
  if (data instanceof Int16Array) return data;
  if (Array.isArray(data)) return Int16Array.from(data, (v) => Number(v) || 0);
  if (data instanceof ArrayBuffer) return new Int16Array(data);
  if (ArrayBuffer.isView(data)) {
    const view = data as ArrayBufferView;
    if (view instanceof Float32Array) {
      const out = new Int16Array(view.length);
      for (let i = 0; i < view.length; i++) {
        const s = Math.max(-1, Math.min(1, view[i]));
        out[i] = s < 0 ? Math.round(s * 32768) : Math.round(s * 32767);
      }
      return out;
    }
    return new Int16Array(view.buffer, view.byteOffset, Math.floor(view.byteLength / 2));
  }
  return null;
}

function pcmEnergy(frame: Int16Array): number {
  if (frame.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < frame.length; i++) {
    const s = frame[i] / 32768;
    sum += s * s;
  }
  return Math.sqrt(sum / frame.length);
}

function maxModelScore(scores: Record<string, unknown>): number {
  let max = 0;
  for (const value of Object.values(scores)) {
    const n =
      typeof value === "number"
        ? value
        : Array.isArray(value)
          ? Number(value[0])
          : Number(value);
    if (Number.isFinite(n) && n > max) max = n;
  }
  return max;
}

function resampleTo16k(input: Float32Array, inputRate: number): Int16Array {
  if (inputRate === TARGET_RATE) {
    const out = new Int16Array(input.length);
    for (let i = 0; i < input.length; i++) {
      const s = Math.max(-1, Math.min(1, input[i]));
      out[i] = s < 0 ? Math.round(s * 32768) : Math.round(s * 32767);
    }
    return out;
  }
  const ratio = inputRate / TARGET_RATE;
  const outLen = Math.max(1, Math.floor(input.length / ratio));
  const out = new Int16Array(outLen);
  for (let i = 0; i < outLen; i++) {
    const src = i * ratio;
    const i0 = Math.floor(src);
    const i1 = Math.min(i0 + 1, input.length - 1);
    const frac = src - i0;
    const s = Math.max(-1, Math.min(1, input[i0] + (input[i1] - input[i0]) * frac));
    out[i] = s < 0 ? Math.round(s * 32768) : Math.round(s * 32767);
  }
  return out;
}

export function useOpenWakeWord({
  onDetected,
  autoResumeAfterDetect = true,
}: UseOpenWakeWordOptions = {}) {
  const [status, setStatus] = useState<WakeWordStatus>("idle");
  const [error, setError] = useState<string | null>(null);
  const [detections, setDetections] = useState<WakeWordDetection[]>([]);
  const [lastLabel, setLastLabel] = useState<string | null>(null);
  const [lastScore, setLastScore] = useState(0);
  const [peakScore, setPeakScore] = useState(0);
  const [micRms, setMicRms] = useState(0);
  const [frameCount, setFrameCount] = useState(0);
  const [pcmRms, setPcmRms] = useState(0);

  const modelRef = useRef<OpenWakeWordHandle | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const contextRef = useRef<AudioContext | null>(null);
  const processorRef = useRef<ScriptProcessorNode | AudioWorkletNode | null>(null);
  const sourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const sinkRef = useRef<GainNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const workletUrlRef = useRef<string | null>(null);
  const pcmRemainderRef = useRef<Int16Array>(new Int16Array(0));
  const startingRef = useRef(false);
  const pausedRef = useRef(false);
  const pumpingRef = useRef(false);
  const frameQueueRef = useRef<Int16Array[]>([]);
  const framesSeenRef = useRef(0);
  const watchTimerRef = useRef<number | null>(null);
  const lastDetectAtRef = useRef(0);
  const detectedResetRef = useRef<number | null>(null);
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
    (rawLabel: string) => {
      const now = Date.now();
      if (now - lastDetectAtRef.current < OPEN_WAKE_WORD_DETECT_COOLDOWN_MS) return;
      lastDetectAtRef.current = now;

      const label = rawLabel === OPEN_WAKE_WORD_MODEL_ID ? OPEN_WAKE_WORD_DISPLAY_LABEL : rawLabel;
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

  const stopMic = useCallback(async () => {
    if (watchTimerRef.current !== null) {
      window.clearTimeout(watchTimerRef.current);
      watchTimerRef.current = null;
    }
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (processorRef.current) {
      if ("onaudioprocess" in processorRef.current) {
        (processorRef.current as ScriptProcessorNode).onaudioprocess = null;
      }
      try {
        processorRef.current.disconnect();
      } catch {
        // ignore
      }
      processorRef.current = null;
    }
    if (workletUrlRef.current) {
      URL.revokeObjectURL(workletUrlRef.current);
      workletUrlRef.current = null;
    }
    analyserRef.current = null;
    try {
      sourceRef.current?.disconnect();
      sinkRef.current?.disconnect();
    } catch {
      // ignore
    }
    sourceRef.current = null;
    sinkRef.current = null;
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (contextRef.current) {
      try {
        await contextRef.current.close();
      } catch {
        // ignore
      }
      contextRef.current = null;
    }
    pcmRemainderRef.current = new Int16Array(0);
  }, []);

  const stop = useCallback(async () => {
    clearDetectedTimer();
    pausedRef.current = false;
    startingRef.current = false;
    frameQueueRef.current = [];
    await stopMic();
    const model = modelRef.current;
    modelRef.current = null;
    if (model) {
      try {
        await model.reset();
      } catch {
        // ignore
      }
    }
    setStatus("idle");
    setError(null);
  }, [clearDetectedTimer, stopMic]);

  const enqueuePcm = useCallback((pcm: Int16Array, model: OpenWakeWordHandle) => {
    if (pausedRef.current || modelRef.current !== model) return;
    const combined = new Int16Array(pcmRemainderRef.current.length + pcm.length);
    combined.set(pcmRemainderRef.current, 0);
    combined.set(pcm, pcmRemainderRef.current.length);
    let offset = 0;
    while (offset + FRAME <= combined.length) {
      frameQueueRef.current.push(combined.slice(offset, offset + FRAME));
      framesSeenRef.current += 1;
      offset += FRAME;
    }
    pcmRemainderRef.current = combined.slice(offset);
    if (frameQueueRef.current.length > 80) {
      frameQueueRef.current.splice(0, frameQueueRef.current.length - 80);
    }
  }, []);

  const pumpFrames = useCallback(async (model: OpenWakeWordHandle) => {
    if (pumpingRef.current) return;
    pumpingRef.current = true;
    try {
      while (frameQueueRef.current.length > 0 && !pausedRef.current && modelRef.current === model) {
        const frame = frameQueueRef.current.shift();
        if (!frame) break;
        const scores = (await model.predict(frame)) as Record<string, unknown>;
        const score = maxModelScore(scores);
        setPcmRms(pcmEnergy(frame));
        setLastScore(score);
        setPeakScore((peak) => (score > peak ? score : peak));
      }
    } catch (err) {
      setError(mapStartError(err));
      setStatus("error");
    } finally {
      pumpingRef.current = false;
      if (frameQueueRef.current.length > 0 && !pausedRef.current && modelRef.current === model) {
        void pumpFrames(model);
      }
    }
  }, []);

  const attachMic = useCallback(
    async (model: OpenWakeWordHandle) => {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });
      streamRef.current = stream;
      for (const track of stream.getAudioTracks()) {
        track.enabled = true;
      }

      const AudioCtx =
        window.AudioContext ||
        (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) {
        throw new Error("This browser does not support the Web Audio API.");
      }
      // Do not force 16 kHz here. Chrome/Windows often accepts a 16 kHz
      // context then feeds MediaStreamSource near-silence. The worklet
      // resamples whatever the device rate is down to 16 kHz.
      const context = new AudioCtx();
      contextRef.current = context;
      if (context.state === "suspended") {
        await context.resume();
      }

      const source = context.createMediaStreamSource(stream);
      sourceRef.current = source;

      const analyser = context.createAnalyser();
      analyser.fftSize = 512;
      analyserRef.current = analyser;
      const levelData = new Uint8Array(analyser.fftSize);
      const tick = () => {
        analyser.getByteTimeDomainData(levelData);
        let sum = 0;
        for (let i = 0; i < levelData.length; i++) {
          const v = (levelData[i] - 128) / 128;
          sum += v * v;
        }
        setMicRms(Math.sqrt(sum / levelData.length));
        rafRef.current = window.requestAnimationFrame(tick);
      };
      rafRef.current = window.requestAnimationFrame(tick);

      const onFrame = (frame: Int16Array) => {
        enqueuePcm(frame, model);
        setFrameCount(framesSeenRef.current);
        void pumpFrames(model);
      };

      const sink = context.createGain();
      // Chrome skips silent graphs; keep a tiny gain so the node keeps running.
      sink.gain.value = 0.0008;
      sinkRef.current = sink;

      try {
        const workletUrl = URL.createObjectURL(
          new Blob([PCM_WORKLET_SOURCE], { type: "application/javascript" })
        );
        workletUrlRef.current = workletUrl;
        await context.audioWorklet.addModule(workletUrl);
        const node = new AudioWorkletNode(context, "pcm-worklet");
        processorRef.current = node;
        node.port.onmessage = (event: MessageEvent<unknown>) => {
          const frame = coerceInt16Pcm(event.data);
          if (frame) onFrame(frame);
        };
        source.connect(analyser);
        source.connect(node);
        node.connect(sink);
        sink.connect(context.destination);
      } catch {
        const processor = context.createScriptProcessor(4096, 1, 1);
        processorRef.current = processor;
        processor.onaudioprocess = (event) => {
          const input = event.inputBuffer.getChannelData(0);
          if (!input || input.length === 0) return;
          onFrame(resampleTo16k(input, event.inputBuffer.sampleRate || context.sampleRate));
        };
        source.connect(analyser);
        source.connect(processor);
        processor.connect(sink);
        sink.connect(context.destination);
      }

      framesSeenRef.current = 0;
      setFrameCount(0);
      setPeakScore(0);
      watchTimerRef.current = window.setTimeout(() => {
        if (framesSeenRef.current < 3 && modelRef.current === model && !pausedRef.current) {
          setError(
            "Microphone opened, but no audio frames reached the detector. Check that Chrome is using the correct mic and that this tab is not muted."
          );
          setStatus("error");
        }
      }, 2500);
    },
    [enqueuePcm, pumpFrames]
  );

  const start = useCallback(async () => {
    if (startingRef.current || modelRef.current) return;

    setError(null);
    setLastLabel(null);
    setLastScore(0);
    setPeakScore(0);
    setMicRms(0);
    setFrameCount(0);
    setPcmRms(0);
    frameQueueRef.current = [];
    const supportError = browserSupportError();
    if (supportError) {
      setError(supportError);
      setStatus("error");
      return;
    }

    startingRef.current = true;
    setStatus("starting");

    try {
      const { OpenWakeWord, configureOrt } = await import("openwakeword-web");
      configureOrt({
        wasmPaths: OPEN_WAKE_WORD_ORT_WASM_PATH,
        numThreads: 1,
      });

      const model = await OpenWakeWord.create({
        baseUrl: OPEN_WAKE_WORD_MODELS_BASE_URL,
        wakewordModels: [OPEN_WAKE_WORD_MODEL_ID],
        threshold: OPEN_WAKE_WORD_THRESHOLD,
        executionProviders: ["wasm"],
        ort: { wasmPaths: OPEN_WAKE_WORD_ORT_WASM_PATH, numThreads: 1 },
        onDetection: ({ label, score }) => {
          setLastScore(score);
          handleDetection(label);
        },
      });

      modelRef.current = model;
      pausedRef.current = false;
      await attachMic(model);
      startingRef.current = false;
      setStatus("listening");
    } catch (err) {
      startingRef.current = false;
      await stop();
      setError(mapStartError(err));
      setStatus("error");
    }
  }, [attachMic, handleDetection, stop]);

  const pause = useCallback(async () => {
    if (!modelRef.current || pausedRef.current) return;
    clearDetectedTimer();
    pausedRef.current = true;
    await stopMic();
    setStatus("paused");
  }, [clearDetectedTimer, stopMic]);

  const resume = useCallback(async () => {
    const model = modelRef.current;
    if (!model || !pausedRef.current) return;
    setError(null);
    try {
      pausedRef.current = false;
      await attachMic(model);
      setStatus("listening");
    } catch (err) {
      setError(mapStartError(err));
      setStatus("error");
    }
  }, [attachMic]);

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
    lastScore,
    peakScore,
    micRms,
    frameCount,
    pcmRms,
    start,
    stop,
    pause,
    resume,
    isSessionActive:
      status === "starting" || status === "listening" || status === "paused" || status === "detected",
    demoPhrase: OPEN_WAKE_WORD_DEMO_LABEL,
  };
}
