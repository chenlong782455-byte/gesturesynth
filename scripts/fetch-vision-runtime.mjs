// The hand-tracking instrument (components/native/Instrument.tsx) loads
// MediaPipe's vision wasm loader and the hand_landmarker model at run time.
// Site code may only load scripts from its own origin — pointing
// FilesetResolver at cdn.jsdelivr.net fails the build check's
// runtime_script_host admission rule. This postbuild step therefore publishes
// both from dist/runtime/, so the page loads them by same-origin paths:
//   - the wasm loader + binaries come from the lockfile-pinned
//     @mediapipe/tasks-vision package already in dependencies (bytes verified
//     against the checksums below, so a drifted install fails the build);
//   - the hand_landmarker float16 model is downloaded from MediaPipe's model
//     bucket with URL, size and sha256 pinned, cached under
//     node_modules/.cache so repeat builds stay offline-friendly.
// Both land at the same-version folder name Instrument.tsx requests.
import { createHash } from "node:crypto";
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const TASKS_VISION_VERSION = "0.10.35";
const RUNTIME_DIR = join("dist", "runtime", `mediapipe-vision-${TASKS_VISION_VERSION}`);
const CACHE_DIR = join("node_modules", ".cache", "vision-runtime");

const WASM_FILES = [
  { name: "vision_wasm_internal.js", sha256: "e7fd9858e8e8f221d9b96eddc11f8e077f263e0b7bbd79d3cbe882b134274f8c", bytes: 322044 },
  { name: "vision_wasm_internal.wasm", sha256: "6a5c64584c2ab61c763b6e204afbdbc7ce1caf7f5216187322bca8df94f646bc", bytes: 11153617 },
  { name: "vision_wasm_nosimd_internal.js", sha256: "438d1fe8ff7f4d946025bc211c291543c037d8a3785ed4eee60f1f521b236296", bytes: 321847 },
  { name: "vision_wasm_nosimd_internal.wasm", sha256: "8a3092d34c79d3f57e6ba8592105e8a90f6b07c27891ffecd14cca428bfd3e31", bytes: 10481398 },
];

// hand_landmarker, float16, revision 1 — MediaPipe's published model bucket.
const MODEL = {
  name: "hand_landmarker.task",
  url: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
  bytes: 7819105,
  sha256: "fbc2a30080c3c557093b5ddfc334698132eb341044ccee322ccf8bcf3607cde1",
};

const verified = (buffer, entry) => {
  const hash = createHash("sha256").update(buffer).digest("hex");
  if (hash !== entry.sha256) {
    throw new Error(`${entry.name}: sha256 ${hash} does not match the pinned ${entry.sha256}`);
  }
  if (buffer.byteLength !== entry.bytes) {
    throw new Error(`${entry.name}: ${buffer.byteLength} bytes, expected the pinned ${entry.bytes}`);
  }
};

async function modelBytes() {
  const cached = join(CACHE_DIR, MODEL.name);
  if (existsSync(cached)) {
    try {
      const buffer = readFileSync(cached);
      verified(buffer, MODEL);
      return buffer;
    } catch {
      // A stale or corrupt cache entry is just refetched.
    }
  }
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const response = await fetch(MODEL.url, { signal: AbortSignal.timeout(120_000) });
      if (!response.ok) throw new Error(`status_${response.status}`);
      const buffer = Buffer.from(await response.arrayBuffer());
      verified(buffer, MODEL);
      mkdirSync(CACHE_DIR, { recursive: true });
      writeFileSync(cached, buffer);
      return buffer;
    } catch (error) {
      lastError = error;
    }
  }
  throw new Error(`${MODEL.name} download failed after 3 attempts: ${lastError?.message ?? lastError}`);
}

try {
  const installed = JSON.parse(readFileSync(join("node_modules", "@mediapipe", "tasks-vision", "package.json"), "utf8"));
  if (installed.version !== TASKS_VISION_VERSION) {
    throw new Error(`@mediapipe/tasks-vision ${installed.version} installed, this step pins ${TASKS_VISION_VERSION}`);
  }
  mkdirSync(join(RUNTIME_DIR, "wasm"), { recursive: true });
  let copied = 0;
  for (const file of WASM_FILES) {
    const buffer = readFileSync(join("node_modules", "@mediapipe", "tasks-vision", "wasm", file.name));
    verified(buffer, file);
    copyFileSync(join("node_modules", "@mediapipe", "tasks-vision", "wasm", file.name), join(RUNTIME_DIR, "wasm", file.name));
    copied += file.bytes;
  }
  copyFileSync(
    join("node_modules", "@mediapipe", "tasks-vision", "vision_bundle.mjs"),
    join(RUNTIME_DIR, "vision_bundle.mjs"),
  );
  const model = await modelBytes();
  writeFileSync(join(RUNTIME_DIR, MODEL.name), model);
  console.log(
    `fetch-vision-runtime: published ${WASM_FILES.length} wasm files (${copied} bytes) and ${MODEL.name} (${MODEL.bytes} bytes) under ${RUNTIME_DIR}/`,
  );
} catch (error) {
  console.error(`fetch-vision-runtime: ${error?.message ?? error}`);
  process.exit(1);
}
