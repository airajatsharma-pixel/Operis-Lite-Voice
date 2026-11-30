#!/usr/bin/env node
/**
 * Downloads pretrained openWakeWord ONNX files (Hey Jarvis demo) and copies
 * AudioWorklet + ONNX Runtime wasm into public/openwakeword for same-origin use.
 */
import { copyFile, mkdir, writeFile, access } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const modelsDir = join(root, "public", "openwakeword", "models");
const ortDir = join(root, "public", "openwakeword", "ort");
const workletSrc = join(root, "node_modules", "openwakeword-web", "src", "mic-worklet.js");
const workletDest = join(root, "public", "openwakeword", "mic-worklet.js");

const RELEASE = "https://github.com/dscripka/openWakeWord/releases/download/v0.5.1";
const MODELS = [
  "melspectrogram.onnx",
  "embedding_model.onnx",
  "hey_jarvis_v0.1.onnx",
];

const ORT_FILES = [
  "ort-wasm-simd-threaded.wasm",
  "ort-wasm-simd-threaded.mjs",
  "ort-wasm-simd-threaded.jsep.wasm",
  "ort-wasm-simd-threaded.jsep.mjs",
  "ort-wasm-simd-threaded.asyncify.wasm",
  "ort-wasm-simd-threaded.asyncify.mjs",
  "ort-wasm-simd-threaded.jspi.wasm",
  "ort-wasm-simd-threaded.jspi.mjs",
];

async function exists(p) {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

async function download(name) {
  const dest = join(modelsDir, name);
  if (await exists(dest)) {
    console.log(`✓ ${name} (already present)`);
    return;
  }
  const url = `${RELEASE}/${name}`;
  process.stdout.write(`↓ ${name} ... `);
  const res = await fetch(url, { redirect: "follow" });
  if (!res.ok) {
    throw new Error(`failed to download ${url} (HTTP ${res.status})`);
  }
  await writeFile(dest, Buffer.from(await res.arrayBuffer()));
  console.log("done");
}

await mkdir(modelsDir, { recursive: true });
await mkdir(ortDir, { recursive: true });

for (const name of MODELS) {
  await download(name);
}

await copyFile(workletSrc, workletDest);
console.log("✓ mic-worklet.js");

const ortSrc = join(root, "node_modules", "onnxruntime-web", "dist");
for (const name of ORT_FILES) {
  await copyFile(join(ortSrc, name), join(ortDir, name));
  console.log(`✓ ${name}`);
}

console.log(`\nAssets ready under public/openwakeword`);
