#!/usr/bin/env node
// Draws the film into one silent file. Needs Node 22+, Chrome and ffmpeg.
//   node tools/render.mjs --out film.mp4 [--size 1920x1080] [--ss 1.5] [--start 0] [--end 5759]
// Every scene gets a browser page of its own, because all twenty do not fit into one. A long scene is split at its cuts.
// Finished parts stay in renders/, so a run that was stopped goes on where it was. The folder is named after the code: change a file and everything is drawn again.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SHOTS, FRAMES } from '../engine/zaman.js';

const arg = (name, or) => { const k = process.argv.indexOf('--' + name); return k > 0 ? process.argv[k + 1] : or; };
const root = join(dirname(fileURLToPath(import.meta.url)), '..'), out = resolve(arg('out', 'film.mp4')), [w, h] = arg('size', '1920x1080').split('x').map(Number), ss = arg('ss', '1.5');
const from = Math.max(0, +arg('start', 0)), to = Math.min(FRAMES - 1, +arg('end', FRAMES - 1));
const code = createHash('sha256'); for (const d of ['assets', 'engine', 'tools']) for (const f of readdirSync(join(root, d), { recursive: true }).sort()) { const p = join(root, d, f); if (!/(^|[\\/])\./.test(f) && statSync(p).isFile()) code.update(join(d, f) + '\0').update(readFileSync(p)); }
const dir = join(root, 'renders', `${w}x${h}-${ss}-${code.digest('hex').slice(0, 10)}`);
if (!(w > 0 && h > 0 && to >= from)) { console.error('Check --size, --start and --end.'); process.exit(1); }

const parts = [];
for (const s of SHOTS) { const p = parts.at(-1); if (p && p.scene === s.scene && s.f0 - p.a < 300) p.b = s.f1; else parts.push({ scene: s.scene, a: s.f0, b: s.f1 }); }
const todo = parts.map(p => ({ ...p, a: Math.max(p.a, from), b: Math.min(p.b, to + 1) })).filter(p => p.b > p.a);
mkdirSync(dir, { recursive: true });
for (const [k, p] of todo.entries()) {
  p.file = join(dir, `${String(p.a).padStart(4, '0')}-${String(p.b - 1).padStart(4, '0')}.mp4`);
  if (existsSync(p.file)) continue;
  console.log(`${k + 1}/${todo.length} ${p.scene}: frames ${p.a} to ${p.b - 1}`);
  const tmp = p.file.replace('.mp4', '.part.mp4'), draw = () => spawnSync(process.execPath, [join(root, 'tools/capture.mjs'), '--url', join(root, 'engine/film.html'), '--video', tmp, '--start', String(p.a), '--end', String(p.b - 1), '--format', 'jpeg', '--quality', '0.97', '--fresh', '--crf', '14', '--maxrate', '0', '--params', `w=${w}&h=${h}&ss=${ss}`], { stdio: ['ignore', 'ignore', 'inherit'] }).status;
  if (draw() !== 0 && draw() !== 0) { console.error(`Frames ${p.a} to ${p.b - 1} could not be drawn.`); process.exit(1); }
  renameSync(tmp, p.file);
}
const list = join(dir, 'list.txt'); writeFileSync(list, todo.map(p => `file '${p.file.replaceAll("'", "'\\''")}'`).join('\n') + '\n');
if (spawnSync('ffmpeg', ['-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', '-movflags', '+faststart', out], { stdio: 'inherit' }).status !== 0) process.exit(1);
console.log(out);
