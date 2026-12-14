// Lanterntide hand-in program (Node 22, standard library only).
// The game itself is the static site under game/ — plain HTML/CSS/JS modules
// that play offline in a desktop browser with no network request. This
// program copies game/ and screenshots/ beside it into the output directory
// (/output in the grader, $MAKEFUN_OUTPUT_DIR locally) and writes the
// dossier the judge reads, using the kit's vendored buildDossier unchanged.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play locally: node serve.ts   then open http://localhost:8080

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The gate's own caps: dossier text budget, at most 4 screenshots of 256 KiB,
// and game/ within its file-count and byte budgets.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`Lanterntide: game, screenshots and dossier.json (${dossier.length} bytes) written to ${out}`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`Lanterntide: dossier refused — ${err.message}`);
    console.error('Fix the named file (screenshot size/count or game budget) and run again.');
    process.exitCode = 1;
  } else {
    throw err;
  }
}
