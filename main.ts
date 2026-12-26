// BotArena — entry check and build step (Node 22+, standard library only).
// Verifies the static app is complete and offline, then hands it in: copies
// game/ and screenshots/ to the output directory and writes dossier.json
// with the vendored make.fun game library, unchanged.
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, type DossierCaps } from "./vendor/makefun-game.ts";

const root = dirname(fileURLToPath(import.meta.url));
const gameDir = join(root, "game");
const pagePath = join(gameDir, "index.html");
const vendorPath = join(root, "vendor", "makefun-game.ts");
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

function fail(reason: string): never {
  console.error("FAIL:", reason);
  process.exit(1);
}

if (!existsSync(pagePath)) fail("game/index.html is missing");
if (!existsSync(vendorPath)) fail("vendor/makefun-game.ts is missing");

const page = readFileSync(pagePath, "utf8");

// Offline guarantee: nothing in the page may reach the network.
const networkPatterns: Array<[RegExp, string]> = [
  [/https?:\/\//i, "absolute URL"],
  [/<script[^>]+src=/i, "external script"],
  [/<link[^>]+href=/i, "external stylesheet"],
  [/@import/i, "CSS import"],
  [/url\(/i, "CSS url()"],
  [/\bfetch\s*\(/, "fetch() call"],
  [/XMLHttpRequest/, "XMLHttpRequest"],
  [/WebSocket/, "WebSocket"],
];
for (const [pattern, label] of networkPatterns) {
  if (pattern.test(page)) fail(`game/index.html contains a ${label}; the app must be offline`);
}

// Every inline script must at least parse.
const scripts = [...page.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((match) => match[1]);
if (scripts.length === 0) fail("game/index.html has no inline script");
for (const script of scripts) {
  try {
    new Function(script.replace('"use strict";', ""));
  } catch (error) {
    fail(`inline script does not parse: ${(error as Error).message}`);
  }
}

// The duel engine must be present: bots, seeded orders, replay hash.
for (const marker of ["runDuel", "generateOrders", "hashDuelLog", "BOT_ROSTER", "runLeaderboard", "compareBotVersions"]) {
  if (!page.includes(marker)) fail(`game/index.html is missing ${marker}`);
}

// Screenshots: 3 or 4 images under screenshots/, each within the caps.
const shotDir = join(root, "screenshots");
const shots = existsSync(shotDir)
  ? readdirSync(shotDir).filter((name) => /\.(png|jpe?g)$/i.test(name)).sort()
  : [];
if (shots.length < 3 || shots.length > 4) fail(`screenshots/ holds ${shots.length} images, want 3 or 4`);
for (const shot of shots) {
  const bytes = statSync(join(shotDir, shot)).size;
  if (bytes > 262144) fail(`screenshots/${shot} is ${bytes} bytes, over the 256 KiB cap`);
}

// Hand the entry in exactly as the gate rebuilds it.
mkdirSync(outDir, { recursive: true });
cpSync(gameDir, join(outDir, "game"), { recursive: true });
cpSync(shotDir, join(outDir, "screenshots"), { recursive: true });
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
writeFileSync(join(outDir, "dossier.json"), buildDossier(outDir, caps));
console.log(`BotArena ready: game/ + ${shots.length} screenshots + dossier.json -> ${outDir}`);
