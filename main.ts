// NOVA LOOP — main.ts
// Hands the game in: copies game/ and screenshots/ next to this file into
// the output directory and writes dossier.json there with buildDossier
// from the kit's vendored library. Node standard library only.
//
// The output directory comes from MAKEFUN_OUTPUT_DIR, or /output when the
// variable is not set. The program NEVER deletes the output directory
// itself: it only clears what is inside it, making children writable
// first (the grader runs as an unprivileged user against a pre-created
// /output whose parent is read-only, so removing /output would fail).
import { chmodSync, cpSync, existsSync, lstatSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000
};

function makeWritable(path: string): void {
  try {
    chmodSync(path, 0o777);
  } catch {
    // A child we cannot chmod we still try to remove below.
  }
}

// Remove one entry inside the output directory, making it (and, for a
// directory, everything under it) writable first.
function removeChild(entry: string): void {
  const st = lstatSync(entry);
  if (st.isDirectory() && !st.isSymbolicLink()) {
    for (const child of readdirSync(entry)) removeChild(join(entry, child));
  }
  makeWritable(entry);
  rmSync(entry, { recursive: true, force: true });
}

// Clear only the CONTENTS of dir; dir itself is never removed.
function clearContents(dir: string): void {
  for (const child of readdirSync(dir)) removeChild(join(dir, child));
}

function main(): void {
  const repoRoot = dirname(fileURLToPath(import.meta.url));
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

  mkdirSync(outDir, { recursive: true });
  clearContents(outDir);

  const gameDir = join(repoRoot, 'game');
  const shotsDir = join(repoRoot, 'screenshots');
  cpSync(gameDir, join(outDir, 'game'), { recursive: true });
  if (existsSync(shotsDir)) {
    cpSync(shotsDir, join(outDir, 'screenshots'), { recursive: true });
  }

  let dossier: Uint8Array;
  try {
    dossier = buildDossier(outDir, CAPS);
  } catch (err) {
    if (err instanceof DossierError) {
      console.error('makefun: dossier refused: ' + err.message);
      process.exit(1);
    }
    throw err;
  }
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  // Prove the file on disk is the dossier we just built: non-empty and
  // inside the gate's 1.5 MiB ceiling for dossier.json.
  const written = statSync(join(outDir, 'dossier.json'));
  if (written.size === 0 || written.size > Math.floor(1.5 * 1024 * 1024)) {
    console.error('makefun: dossier on disk is ' + written.size + ' bytes, expected 1..1572864');
    process.exit(1);
  }
  console.log('makefun: wrote ' + join(outDir, 'dossier.json') + ' (' + dossier.length + ' bytes)');
}

main();
