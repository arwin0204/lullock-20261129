// Lullock — main.ts
// The hand-in program (Node 22, standard library only). It copies this
// repository's game/ and screenshots/ beside it into /output — or into
// MAKEFUN_OUTPUT_DIR when that is set — and writes /output/dossier.json
// with buildDossier from the vendored make.fun house library.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The output directory is created, never deleted: the grader hands main.ts
// an empty writable /output, and removing the directory itself would fail
// there. Copying over it is all the hand-in needs.
mkdirSync(outDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

// The gate's own caps, as the kit states them: only text_max_bytes shapes
// the dossier's bytes; the rest refuse an entry the scorer would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(describeRefusals(outDir, caps, err));
  process.exitCode = 1;
}

// ---- readable refusal report: every reason buildDossier would refuse ----

function isDir(path: string): boolean {
  try {
    return lstatSync(path).isDirectory();
  } catch {
    return false;
  }
}

function readDir(path: string, shown: string, found: string[]) {
  try {
    return readdirSync(path, { withFileTypes: true });
  } catch {
    found.push(`dossier: ${shown} cannot be read`);
    return [];
  }
}

function fmt(n: number): string {
  return n.toLocaleString('en-US');
}

// Walk game/ and screenshots/ the way buildDossier walks them and collect
// every cap or rule they break, so a local run prints all of them at once
// instead of stopping at the first one buildDossier meets.
function collectRefusals(dir: string, caps: DossierCaps): string[] {
  const found: string[] = [];
  const gameDir = join(dir, 'game');
  if (!isDir(gameDir)) {
    found.push('dossier: game/ is missing or not a directory (it holds the static files, index.html at its root)');
  } else {
    const files: { path: string; bytes: number }[] = [];
    const dirs: string[] = [];
    const longPaths: string[] = [];
    const perTop = new Map<string, number>();
    let entries = 0;
    const stack = [''];
    while (stack.length > 0) {
      const rel = stack.pop()!;
      for (const entry of readDir(rel === '' ? gameDir : join(gameDir, rel), rel === '' ? 'game/' : `game/${rel}/`, found)) {
        const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
        if (Buffer.byteLength(path) > caps.game_path_max_bytes) {
          longPaths.push(`dossier cap: game/${path} is a path of ${fmt(Buffer.byteLength(path))} bytes (max ${fmt(caps.game_path_max_bytes)})`);
        }
        entries++;
        const top = path.split('/')[0]!;
        const stat = lstatSync(join(gameDir, path));
        if (stat.isDirectory()) {
          dirs.push(path);
          stack.push(path);
        } else if (stat.isFile()) {
          files.push({ path, bytes: stat.size });
        } else {
          found.push(`dossier: game/${path} is a symbolic link or special file (game/ holds plain files and directories only)`);
        }
        if (rel !== '') perTop.set(top, (perTop.get(top) ?? 0) + 1);
      }
    }
    found.push(...longPaths.slice(0, 5));
    if (longPaths.length > 5) {
      found.push(`dossier cap: ... and ${fmt(longPaths.length - 5)} more paths under game/ over ${fmt(caps.game_path_max_bytes)} bytes`);
    }
    if (entries > caps.game_max_files) {
      const most = [...perTop.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([top, count]) => `game/${top}/ (${fmt(count)})`);
      found.push(`dossier cap: game/ has ${fmt(entries)} files and directories (max ${fmt(caps.game_max_files)})${most.length > 0 ? `; the most in ${most.join(', ')}` : ''}`);
    }
    const total = files.reduce((sum, f) => sum + f.bytes, 0);
    if (total > caps.game_max_bytes) {
      const largest = [...files]
        .sort((a, b) => b.bytes - a.bytes)
        .slice(0, 3)
        .map((f) => `game/${f.path} (${fmt(f.bytes)} bytes)`);
      found.push(`dossier cap: game/'s files come to ${fmt(total)} bytes (max ${fmt(caps.game_max_bytes)}); the largest: ${largest.join(', ')}`);
    }
    const index = files.find((f) => f.path === 'index.html');
    if (dirs.includes('index.html')) {
      found.push('dossier: game/index.html is a directory, not the page');
    } else if (index === undefined) {
      found.push('dossier: game/index.html is missing (the page a browser opens, at game/\'s root)');
    } else if (index.bytes > INDEX_HTML_MAX_BYTES) {
      found.push(`dossier cap: game/index.html is ${fmt(index.bytes)} bytes (max ${fmt(INDEX_HTML_MAX_BYTES)})`);
    }
  }

  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isDir(shotsDir)) {
    found.push('dossier: screenshots/ is missing or not a directory (it holds the screenshots, the first by name the cover)');
  } else {
    const shots = readDir(shotsDir, 'screenshots/', found)
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > maxShots) {
      found.push(`dossier cap: screenshots/ has ${fmt(shots.length)} files (max ${fmt(maxShots)}): ${shots.join(', ')}`);
    }
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const path = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        found.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      if (lstatSync(path).size > maxShotBytes) {
        found.push(`dossier cap: screenshots/${name} is ${fmt(lstatSync(path).size)} bytes (max ${fmt(maxShotBytes)})`);
      }
      const head = Buffer.alloc(8);
      const fd = openSync(path, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      if (!head.equals(pngMagic) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images)`);
      }
    }
  }
  return found;
}

function describeRefusals(dir: string, caps: DossierCaps, err: Error): string {
  let found: string[] = [];
  try {
    found = collectRefusals(dir, caps);
  } catch {
    // A file that went away mid-walk: buildDossier's own words below still
    // name what it refused.
  }
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length === 1 ? '1 reason' : `${found.length} reasons`}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
