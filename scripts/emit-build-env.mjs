// Writes lib/generated/build-env.json from NEXT_PUBLIC_BUILD_ENV before Next
// compiles. The client loader imports this file instead of reading
// process.env.NEXT_PUBLIC_BUILD_ENV, which Next inlines as a literal and then
// constant-folds: a production bundle would drop the guard, and a preview
// bundle would drop the loader (and the owner's measurement ids) entirely.
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const out = join(root, "lib", "generated", "build-env.json");
const production = process.env.NEXT_PUBLIC_BUILD_ENV === "production";
mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, `${JSON.stringify({ production }, null, 2)}\n`);
console.log(`emit-build-env: production=${production}`);
