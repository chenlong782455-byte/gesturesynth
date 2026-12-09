#!/usr/bin/env node
// Writes the build environment into a JSON module the client can import.
// A process.env.NEXT_PUBLIC_BUILD_ENV comparison is folded by the bundler and
// can erase either the measurement ids (preview bundle) or the production-only
// guard (production bundle). A JSON import is not folded, so both survive.
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

const out = join("lib", "generated", "build-env.json");
const env = process.env.NEXT_PUBLIC_BUILD_ENV === "production" ? "production" : "preview";
await mkdir(dirname(out), { recursive: true });
await writeFile(out, `${JSON.stringify({ NEXT_PUBLIC_BUILD_ENV: env }, null, 2)}\n`);
console.log(`emit-build-env: ${env}`);
