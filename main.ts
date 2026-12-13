// Emberwick — The Drowned Spire: hand-in program (Node 22, standard library
// only). Copies game/ and screenshots/ from beside this file to /output (or
// MAKEFUN_OUTPUT_DIR outside the grader) and writes dossier.json there with
// the vendored make.fun library, exactly as the gate will rebuild it.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The gate's own caps: only text_max_bytes shapes the dossier bytes; the rest
// make this program refuse the same entries the scorer would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyEntry(name: string): void {
  const from = join(here, name);
  if (!existsSync(from)) {
    console.error(`main.ts: ${name}/ is missing beside main.ts`);
    process.exitCode = 1;
    return;
  }
  cpSync(from, join(out, name), { recursive: true });
}

mkdirSync(out, { recursive: true });
copyEntry("game");
copyEntry("screenshots");

if (!process.exitCode) {
  try {
    writeFileSync(join(out, "dossier.json"), buildDossier(out, caps));
    console.log(`main.ts: wrote ${join(out, "dossier.json")}`);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: no dossier.json written: ${err.message}`);
      process.exitCode = 1;
    } else {
      throw err;
    }
  }
}
