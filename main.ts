import { copyFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";

const botDir = process.env.MAKEFUN_BOT_DIR ?? "/bot";
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

const source = join(botDir, "BOUNTY.json");
const target = join(outDir, "BOUNTY.json");

try {
  mkdirSync(outDir, { recursive: true });
  copyFileSync(source, target);
} catch (error) {
  console.error(`Failed to copy BOUNTY.json from ${source} to ${target}:`, error);
  process.exit(1);
}
