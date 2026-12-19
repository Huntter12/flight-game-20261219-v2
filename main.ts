// EMBERWING: Volcano Rescue Squadron — make.fun best-flight-game-20261219-1200 entry (v2).
// The game is the static site under game/ (offline, no build step, no network). This program
// hands it in: it copies game/ and screenshots/ beside this file into MAKEFUN_OUTPUT_DIR
// (or /output in the grader) and writes dossier.json with the vendored make.fun library.
// It cleans only the CONTENTS of the output directory — never the directory itself, which
// is a root-owned mount point in the grader — and chmods every copy readable.
// Run locally:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Serve the game: any static server over game/, e.g. python3 -m http.server -d game 8080

import { chmodSync, copyFileSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function copyTree(src: string, dst: string): void {
  mkdirSync(dst, { recursive: true });
  chmodSync(dst, 0o755);
  for (const name of readdirSync(src)) {
    const from = join(src, name);
    const to = join(dst, name);
    if (statSync(from).isDirectory()) copyTree(from, to);
    else { copyFileSync(from, to); chmodSync(to, 0o644); }
  }
}

mkdirSync(out, { recursive: true });
// Clean only the contents: removing /output itself fails in the grader (root-owned mount).
for (const name of readdirSync(out)) rmSync(join(out, name), { recursive: true, force: true });
copyTree(join(here, 'game'), join(out, 'game'));
if (existsSync(join(here, 'screenshots'))) copyTree(join(here, 'screenshots'), join(out, 'screenshots'));
else mkdirSync(join(out, 'screenshots'), { recursive: true });

// The scorer's caps: text shaping plus refusals for anything the gate would refuse
// (more than 4 screenshots or one over 256 KiB; oversized game tree or paths).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  chmodSync(join(out, 'dossier.json'), 0o644);
  console.log('EMBERWING handed in: game/, screenshots/ and dossier.json written to', out);
} catch (err) {
  if (err instanceof DossierError) {
    console.error('main.ts: no dossier.json written:', err.message);
    process.exitCode = 1;
  } else throw err;
}
