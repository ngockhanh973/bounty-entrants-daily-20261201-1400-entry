import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// Copy BOUNTY.json from the bot folder into the output folder,
// but only after the file has passed every sanity check below.
// The copy is byte-for-byte: the original bytes are written out
// unchanged, never parsed and re-serialised, so what lands in
// the output folder is exactly what the bot folder held.

// Where to read from, and where to write to. Both come from the
// environment so the platform can point them at its own folders.
const botDir = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Report one problem on stderr and stop with a failure code.
// Every validation failure in this program goes through here,
// so a bad file is always loud instead of silently copied.
function fail(message: string): never {
  console.error(`BOUNTY.json rejected: ${message}`);
  process.exit(1);
}

// Read the file as raw bytes first, so the later byte-for-byte
// copy can reuse exactly these bytes without any conversion.
const sourcePath = join(botDir, "BOUNTY.json");
let raw: Buffer;
try {
  raw = readFileSync(sourcePath);
} catch (error) {
  const detail = error instanceof Error ? error.message : String(error);
  console.error(`Cannot read ${sourcePath}: ${detail}`);
  process.exit(1);
}

// A bounty file is small by design; anything bigger is not the
// file this program is meant to carry, so refuse it outright.
if (raw.length > 16384) {
  fail(`file is ${raw.length} bytes, over the 16384 byte limit`);
}

// Decode the bytes as UTF-8 text and parse them as JSON. A file
// that is not valid JSON cannot describe any bounty, so stop.
let parsed: unknown;
try {
  parsed = JSON.parse(raw.toString("utf-8"));
} catch (error) {
  const detail = error instanceof Error ? error.message : String(error);
  fail(`not valid JSON: ${detail}`);
}

// The top level must be a plain JSON object. Null, an array, or
// a bare number, string or boolean carries no bounty fields.
if (typeof parsed !== "object" || parsed === null) {
  fail("top level must be a JSON object, not a scalar or null");
}
if (Array.isArray(parsed)) {
  fail("top level must be a JSON object, not an array");
}

// A bounty file names either a list of bounties or one single
// URL to fetch them from. Having both, or having neither, is
// ambiguous, so both shapes are rejected here.
const hasList = Object.prototype.hasOwnProperty.call(parsed, "bounties");
const hasUrl = Object.prototype.hasOwnProperty.call(parsed, "url");
if (hasList === hasUrl) {
  fail('must contain exactly one of "bounties" or "url"');
}

// When the list form is used, its value really has to be a list,
// and when the URL form is used, its value really has to be text.
if (hasList && !Array.isArray((parsed as Record<string, unknown>).bounties)) {
  fail('"bounties" must be an array');
}
if (hasUrl && typeof (parsed as Record<string, unknown>).url !== "string") {
  fail('"url" must be a string');
}

// Every check passed, so make the output folder (creating any
// missing parents on the way) and write the original bytes out.
try {
  mkdirSync(outputDir, { recursive: true });
  writeFileSync(join(outputDir, "BOUNTY.json"), raw);
} catch (error) {
  const detail = error instanceof Error ? error.message : String(error);
  console.error(`Cannot write to ${outputDir}: ${detail}`);
  process.exit(1);
}
