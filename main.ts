// Sprout Rush — the entry program (Node 22, standard library only).
// It hands the game in: copies this repository's game/ and screenshots/
// beside it into /output (or $MAKEFUN_OUTPUT_DIR outside the grader)
// and writes /output/dossier.json with the kit's vendored library.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps (from the competition's gate): only
// text_max_bytes shapes the bytes; the rest refuse an entry the scorer
// would refuse, so failing here is failing the same way there.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

// A quick pre-flight of our own, so a local run names the problem in
// plain words instead of only the library's first refusal.
function preflight(): string[] {
  const problems: string[] = [];
  const gameDir = join(here, 'game');
  if (!existsSync(join(gameDir, 'index.html'))) {
    problems.push('game/index.html is missing (the page a browser opens)');
  }
  const shotsDir = join(here, 'screenshots');
  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ is missing (it holds the 3 or 4 screenshots)');
  } else {
    const shots = readdirSync(shotsDir)
      .filter((name) => !name.startsWith('.') && lstatSync(join(shotsDir, name)).isFile())
      .sort();
    if (shots.length < 3 || shots.length > 4) {
      problems.push(`screenshots/ holds ${shots.length} images, not 3 or 4`);
    }
    for (const name of shots) {
      const bytes = readFileSync(join(shotsDir, name));
      if (bytes.length > 262144) problems.push(`screenshots/${name} is over 256 KiB`);
      const isPng = bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50;
      const isJpeg = bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
      if (!isPng && !isJpeg) problems.push(`screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }
  return problems;
}

const problems = preflight();
if (problems.length > 0) {
  for (const problem of problems) console.error(`main.ts: ${problem}`);
  process.exit(1);
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (err instanceof DossierError) fail(`no dossier.json written: ${err.message}`);
  throw err;
}

console.log('main.ts: wrote dossier.json for Sprout Rush');
