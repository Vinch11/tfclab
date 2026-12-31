// Run after a production build: the public release probe must bypass the PWA
// cache and navigation app-shell. It is not a physiological/plan engine change.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const sw=readFileSync("dist/sw.js","utf8");
const manifest=JSON.parse(readFileSync("dist/plan-release.json","utf8"));
assert.ok(manifest.releaseId, "release JSON was not emitted");
assert.doesNotMatch(sw, /(?:["']?url["']?\s*:\s*["']\/?plan-release\.json["'])/, "release probe was precached");
assert.match(sw, /NetworkOnly[^;]{0,300}cache:\s*["']no-store["']/, "release probe lacks network-only/no-store");
assert.match(sw, /plan-release\\\.json|plan-release\.json/, "release probe route missing");
console.log("Release JSON emitted, excluded from precache and served network-only.");
