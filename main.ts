// Dovetail's hand-in program (Node 22, standard library only).
// It copies game/ and screenshots/ from beside this file to /output (or $MAKEFUN_OUTPUT_DIR)
// and writes dossier.json there with the vendored make.fun library, unchanged. It prints the files
// and bytes it copied, and exits 1 without touching the output when game/index.html or screenshots/
// is missing.
//
//   MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's caps: only text_max_bytes shapes the dossier's bytes; the rest refuse an oversized entry.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** What is missing from the tree beside this file, as one line each; empty when the tree is complete. */
function missingFromTree(): string[] {
  const kind = (path: string): 'file' | 'directory' | null => {
    const st = statSync(join(here, path), { throwIfNoEntry: false });
    return st === undefined ? null : st.isDirectory() ? 'directory' : st.isFile() ? 'file' : null;
  };
  const missing: string[] = [];
  if (kind('game') !== 'directory') missing.push('game/ (the directory of the playable game)');
  else if (kind('game/index.html') !== 'file') missing.push('game/index.html (the page the game opens on)');
  if (kind('screenshots') !== 'directory') missing.push('screenshots/ (the renders of the game)');
  return missing;
}

/** The files under a directory and their sizes, summed. */
function measure(dir: string): { files: number; bytes: number } {
  let files = 0;
  let bytes = 0;
  for (const entry of readdirSync(dir, { withFileTypes: true, recursive: true })) {
    if (!entry.isFile()) continue;
    files++;
    bytes += statSync(join(entry.parentPath, entry.name)).size;
  }
  return { files, bytes };
}

/** Copy one directory of the repository into the output, replacing what a previous run left there. */
function copyTree(name: string): { files: number; bytes: number } {
  const from = join(here, name);
  const to = join(out, name);
  rmSync(to, { recursive: true, force: true });
  mkdirSync(to, { recursive: true });
  cpSync(from, to, { recursive: true });
  return measure(to);
}

// Check the tree before touching the output, so an incomplete checkout never replaces a good hand-in.
const missing = missingFromTree();
if (missing.length > 0) {
  console.error(`main.ts: the tree beside this file is incomplete, nothing written to ${out}:`);
  for (const line of missing) console.error(`  missing ${line}`);
  process.exit(1);
}

mkdirSync(out, { recursive: true });
const game = copyTree('game');
const screenshots = copyTree('screenshots');

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`dovetail: wrote to ${out}`);
  console.log(`  game/         ${game.files} files, ${game.bytes} bytes`);
  console.log(`  screenshots/  ${screenshots.files} files, ${screenshots.bytes} bytes`);
  console.log(`  dossier.json  ${dossier.length} bytes`);
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  console.error(`main.ts: no dossier.json written: ${error.message}`);
  process.exitCode = 1;
}
