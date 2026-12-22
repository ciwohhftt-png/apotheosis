// Bundel web app jadi aset statis yang dibaca WebView Android.
// Hasilnya (app/src/main/assets/www) ikut dikomit, jadi GitHub Actions tidak butuh npm.
import { build } from 'esbuild';
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '..', 'app', 'src', 'main', 'assets', 'www');

// chart.html + chart/ adalah distribusi siap pakai (tidak ada sumbernya di web/): jangan ikut terhapus.
const KEEP = new Set(['chart', 'chart.html']);
mkdirSync(out, { recursive: true });
for (const n of readdirSync(out)) if (!KEEP.has(n)) rmSync(join(out, n), { recursive: true, force: true });

await build({
  entryPoints: [join(here, 'src', 'main.ts')],
  bundle: true,
  minify: true,
  format: 'iife',
  target: 'es2019',
  outfile: join(out, 'app.js'),
  legalComments: 'external', // menjaga pemberitahuan lisensi Apache-2.0 Lightweight Charts
  logLevel: 'info',
});

cpSync(join(here, 'static'), out, { recursive: true });

// Lisensi pihak ketiga (Lightweight Charts: Apache-2.0, wajib atribusi)
const lic = join(out, 'licenses');
mkdirSync(lic, { recursive: true });
for (const f of ['LICENSE', 'NOTICE']) {
  const p = join(here, 'node_modules', 'lightweight-charts', f);
  if (existsSync(p)) cpSync(p, join(lic, `lightweight-charts-${f}.txt`));
}
// Ikon Lucide (ISC): salin lisensi
const lp = join(here, 'node_modules', 'lucide', 'LICENSE');
if (existsSync(lp)) cpSync(lp, join(lic, 'lucide-LICENSE.txt'));
// mp4-muxer (MIT): perekam video
const mp = join(here, 'node_modules', 'mp4-muxer', 'LICENSE');
if (existsSync(mp)) cpSync(mp, join(lic, 'mp4-muxer-LICENSE.txt'));
console.log('OK ->', out);
