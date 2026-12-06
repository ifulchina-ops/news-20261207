// The Monday Brief — Monday 7 December 2026 in one front page.
//
// Copies the pre-built broadsheet (assets/front-page.png, generated and
// verified during the build session) to the grader's output path and
// checks the result before finishing. Runs with no network; the image
// bytes are identical on every run.
//
// Stories on the page (each sourced and dated on the page itself):
//   Lead    Israel Says Hamas Chief Killed in Gaza Strike (WH News, 7 Dec)
//   Markets Bitcoin Steadies After Quantum-Scare Crash (Kaupr/CoinDesk)
//   Indonesia Decides How to Pick a Vice-President (Zona Indonesia, 7 Dec)
//   Rupiah Braces for Dollar Pressure (Kontan, 6-7 Dec)
//   Spy Chief Warns AI Is a New Front Line (WH News, Doha Forum 5 Dec)
//   Monday Briefs: Berlin EU finance talks, Sri Lanka scam arrests,
//   Pakistan mine attack, China tunnel fire.

import { copyFileSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { createHash } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = join(HERE, "assets", "front-page.png");
const EXPECTED_SHA256 =
  "5e70110c77fb49795e50fbf12f6c9e7859b5a00df7132167758005726edb8d0a";
const MAX_BYTES = 1_048_576;
const MAX_DIM = 1024;

function fail(message: string): never {
  console.error(`news-20261207: ${message}`);
  process.exit(1);
}

// The sealed gate wants a whole PNG (or JPEG) of at most 1 MiB and
// 1024x1024. Verify the PNG signature and read the IHDR dimensions so
// a truncated or oversized asset fails loudly here, not at the gate.
function checkPng(data: Buffer): { width: number; height: number } {
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  for (let i = 0; i < signature.length; i++) {
    if (data[i] !== signature[i]) fail("entry.png is not a PNG (bad signature)");
  }
  if (data.toString("ascii", 12, 16) !== "IHDR") fail("entry.png has no IHDR chunk");
  const width = data.readUInt32BE(16);
  const height = data.readUInt32BE(20);
  if (width > MAX_DIM || height > MAX_DIM) {
    fail(`entry.png is ${width}x${height}, over the ${MAX_DIM}x${MAX_DIM} limit`);
  }
  return { width, height };
}

function main(): void {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
  mkdirSync(outDir, { recursive: true });
  const dst = join(outDir, "entry.png");

  copyFileSync(SRC, dst);

  const data = readFileSync(dst);
  if (data.length > MAX_BYTES) {
    fail(`entry.png too large: ${data.length} bytes (limit ${MAX_BYTES})`);
  }
  if (statSync(dst).size !== data.length) fail("entry.png changed while reading");
  const { width, height } = checkPng(data);

  const got = createHash("sha256").update(data).digest("hex");
  if (got !== EXPECTED_SHA256) {
    fail(`sha256 mismatch: ${got} != ${EXPECTED_SHA256}`);
  }

  console.log(
    `wrote ${dst} (${data.length} bytes, ${width}x${height}, sha256 ${got.slice(0, 12)}…)`,
  );
}

main();
