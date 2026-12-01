// Sunpetal Acres hand-in (Node 22, standard library only): copy this repository's
// game/ and screenshots/ beside this file into /output and write /output/dossier.json
// with the vendored make.fun library. Outside the grader, MAKEFUN_OUTPUT_DIR
// stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { chmodSync, cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { closeSync, lstatSync, openSync, readdirSync, readSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import { DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The hand-in's modes are fixed: files 0644, directories 0755, whatever the
// repository's own umask was when the files were written.
for (const root of [join(out, 'game'), join(out, 'screenshots')]) {
  const pending = [root];
  while (pending.length > 0) {
    const dir = pending.pop()!;
    chmodSync(dir, 0o755);
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) pending.push(path);
      else if (entry.isFile()) chmodSync(path, 0o644);
      // Symbolic links are never followed or chmodded: a link could point
      // outside the output tree, and its target's mode is not ours to set.
    }
  }
}

// NOTE: never chmod the output root itself. The grader owns /output — it is a
// root-owned mount point and this program runs as an unprivileged user, so
// chmod on it fails EPERM and kills the run before any output is written. The
// loop above already fixes the modes of everything this program created under
// the root, which is all that needs fixing; the root's own mode is the
// grader's business, not the entry's.

// The scorer's caps: text_max_bytes shapes the dossier text; the rest refuse an
// entry the scorer would refuse (more than 4 screenshots or one over 256 KiB;
// more than 993 files in game/ or 48 MiB of game files in all, or a path under
// game/ over 1000 bytes: game/ counts beside /output's own 1000-entry cap, its
// screenshots/ and dossier.json).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(
    join(out, 'dossier.json'),
    buildDossier(out, caps),
  );
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; list every one, each path with the
  // cap it is over, and exit 1. The grader keeps a run's output from you, so a
  // local run (above) is where you read this before you submit.
  console.error(refusalSummary(out, 'game', caps, err));
  process.exitCode = 1;
}

// ---- dossier refusals: the same checks buildDossier makes, listed in full ----

/** One line per problem `dir`/`root` has under `caps`, so a failed run says why. */
function listRefusals(dir: string, root: 'game' | 'app', caps: DossierCaps): string[] {
  const problems: string[] = [];
  const fmt = (v: number): string => v.toLocaleString('en-US');
  const isDir = (path: string): boolean => {
    try {
      return lstatSync(path).isDirectory();
    } catch {
      return false;
    }
  };
  const readDir = (path: string, shown: string) => {
    try {
      return readdirSync(path, { withFileTypes: true });
    } catch {
      problems.push(`dossier: ${shown} cannot be read`);
      return [];
    }
  };

  // Walk the game tree the way buildDossier walks it: every entry counts, and
  // the files' sizes are summed.
  const tree = join(dir, root);
  const capFiles = (caps as unknown as Record<string, number | undefined>)[`${root}_max_files`] ?? Infinity;
  const capBytes = (caps as unknown as Record<string, number | undefined>)[`${root}_max_bytes`] ?? Infinity;
  const capPath = (caps as unknown as Record<string, number | undefined>)[`${root}_path_max_bytes`] ?? GAME_PATH_MAX_BYTES;
  if (!isDir(tree)) {
    problems.push(`dossier: ${root}/ is missing or not a directory (it holds the static game files, index.html at its root)`);
  } else {
    const files: { path: string; bytes: number }[] = [];
    const dirs: string[] = [];
    const overlong: string[] = [];
    const perTop = new Map<string, number>();
    let entries = 0;
    const pending = [''];
    while (pending.length > 0) {
      const rel = pending.pop()!;
      const shown = rel === '' ? `${root}/` : `${root}/${rel}/`;
      for (const entry of readDir(rel === '' ? tree : join(tree, rel), shown)) {
        const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
        if (Buffer.byteLength(path) > capPath) {
          overlong.push(`dossier cap: ${root}/${path} is a path of ${fmt(Buffer.byteLength(path))} bytes (max ${fmt(capPath)})`);
        }
        entries += 1;
        const top = path.split('/')[0]!;
        const st = lstatSync(join(tree, path));
        if (st.isDirectory()) {
          dirs.push(path);
          pending.push(path);
        } else if (st.isFile()) files.push({ path, bytes: st.size });
        else problems.push(`dossier: ${root}/${path} is a symbolic link or special file (${root}/ holds plain files and directories only)`);
        if (rel !== '') perTop.set(top, (perTop.get(top) ?? 0) + 1);
      }
    }
    problems.push(...overlong.slice(0, 5));
    if (overlong.length > 5) problems.push(`dossier cap: ... and ${fmt(overlong.length - 5)} more paths under ${root}/ over ${fmt(capPath)} bytes`);
    if (entries > capFiles) {
      const biggest = [...perTop].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([top, count]) => `${root}/${top}/ (${fmt(count)})`);
      problems.push(`dossier cap: ${root}/ has ${fmt(entries)} files and directories (max ${fmt(capFiles)})${biggest.length > 0 ? `; the most in ${biggest.join(', ')}` : ''}`);
    }
    const totalBytes = files.reduce((sum, f) => sum + f.bytes, 0);
    if (totalBytes > capBytes) {
      const largest = [...files].sort((a, b) => b.bytes - a.bytes).slice(0, 3).map((f) => `${root}/${f.path} (${fmt(f.bytes)} bytes)`);
      problems.push(`dossier cap: ${root}/'s files come to ${fmt(totalBytes)} bytes (max ${fmt(capBytes)}); the largest: ${largest.join(', ')}`);
    }
    const index = files.find((f) => f.path === 'index.html');
    if (dirs.includes('index.html')) problems.push(`dossier: ${root}/index.html is a directory, not the page`);
    else if (index === undefined) problems.push(`dossier: ${root}/index.html is missing (the page a browser opens, at ${root}/'s root)`);
    else if (index.bytes > INDEX_HTML_MAX_BYTES) problems.push(`dossier cap: ${root}/index.html is ${fmt(index.bytes)} bytes (max ${fmt(INDEX_HTML_MAX_BYTES)})`);
  }

  // screenshots/: plain files whose names do not start with '.', in name order.
  const shotsDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!isDir(shotsDir)) {
    problems.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
  } else {
    const shots = readDir(shotsDir, 'screenshots/')
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) problems.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > maxShots) problems.push(`dossier cap: screenshots/ has ${fmt(shots.length)} files (max ${fmt(maxShots)}): ${shots.join(', ')}`);
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      const path = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) problems.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      if (lstatSync(path).size > maxShotBytes) problems.push(`dossier cap: screenshots/${name} is ${fmt(lstatSync(path).size)} bytes (max ${fmt(maxShotBytes)})`);
      const head = Buffer.alloc(8);
      const fd = openSync(path, 'r');
      try {
        readSync(fd, head, 0, 8, 0);
      } finally {
        closeSync(fd);
      }
      if (!head.equals(pngMagic) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        problems.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images)`);
      }
    }
  }
  return problems;
}

/** What main.ts prints on stderr when buildDossier refuses: every refusal found, then buildDossier's own words. */
function refusalSummary(dir: string, root: 'game' | 'app', caps: DossierCaps, err: Error): string {
  let found: string[] = [];
  try {
    found = listRefusals(dir, root, caps);
  } catch {
    // A file that went away mid-walk: buildDossier's own words below still name it.
  }
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length === 1 ? '1 reason' : `${found.length} reasons`}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
