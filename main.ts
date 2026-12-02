// MOTHLIGHT — entrypoint: stage the playable game and its screenshots into
// the output directory and write the make.fun dossier for the bundle.
//
// Run it from anywhere (the grader runs `node /bot/main.ts` with cwd=/):
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// With MAKEFUN_OUTPUT_DIR unset it stages into ./out. Any failure (a missing
// source tree, a copy error, or a dossier the gate refuses) is reported on
// stderr and the process exits non-zero, so a broken build can never look
// like a successful one.

import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// The dossier caps come straight from this bounty's gate: at most 4
// screenshots of 256 KiB each, at most 993 entries under game/ (the grader
// counts game/, screenshots/ and dossier.json itself toward its 1000-entry
// output cap), and 160 KiB of source text in the dossier.
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
};

// The two trees the entry hands in, relative to the repository root.
const SOURCE_TREES = ['game', 'screenshots'];

// The directory this script lives in. The grader runs `node /bot/main.ts`
// with cwd=/, so source trees must resolve against the script's own
// location — never against process.cwd(), which is only correct when the
// entry is run from the repository root by hand.
const SCRIPT_DIR = dirname(fileURLToPath(import.meta.url));

/** Where the staged entry goes: $MAKEFUN_OUTPUT_DIR, or ./out when unset. */
function outputDir() {
  const raw = (process.env.MAKEFUN_OUTPUT_DIR ?? '').trim();
  return resolve(raw === '' ? 'out' : raw);
}

/** Fail loudly with a single clear line and a non-zero exit code. */
function fail(message) {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

/**
 * Copy one tree into the output directory, file by file, creating
 * directories as needed. Symlinks and other special files are refused
 * rather than followed: the dossier writer rejects them anyway, so a
 * quiet copy of one would only waste a build.
 */
function stageTree(sourceDir, targetDir) {
  if (!existsSync(sourceDir)) {
    fail(`missing source tree: ${sourceDir} does not exist in the repository`);
  }
  if (!statSync(sourceDir).isDirectory()) {
    fail(`source tree is not a directory: ${sourceDir}`);
  }
  mkdirSync(targetDir, { recursive: true });
  for (const entry of readdirSync(sourceDir, { withFileTypes: true })) {
    const from = join(sourceDir, entry.name);
    const to = join(targetDir, entry.name);
    if (entry.isDirectory()) {
      stageTree(from, to);
    } else if (entry.isFile()) {
      writeFileSync(to, readFileSync(from));
    } else {
      fail(`refusing to copy ${from}: not a plain file or directory`);
    }
  }
}

/** Stage game/ and screenshots/, then write dossier.json for the result. */
function build() {
  const out = outputDir();
  for (const tree of SOURCE_TREES) {
    stageTree(join(SCRIPT_DIR, tree), join(out, tree));
  }

  let dossier;
  try {
    dossier = buildDossier(out, DOSSIER_CAPS);
  } catch (err) {
    fail(`dossier build failed: ${err.message}`);
  }
  const dossierPath = join(out, 'dossier.json');
  writeFileSync(dossierPath, dossier);
  console.log(`main.ts: staged ${SOURCE_TREES.join(' + ')} into ${out}`);
  console.log(`main.ts: wrote ${dossierPath} (${dossier.length} bytes)`);
}

try {
  build();
} catch (err) {
  fail(err instanceof Error ? err.message : String(err));
}
