// Build Apotheosis (TradeCanvas) -> runtime APK + dist lokal.
// Satu perintah:  cd web-tradecanvas && npm install && npm run build
// Hasil: app/src/main/assets/www/ (dibaca WebView via Gateway apotheosis.local)
//        web/static/              (sinkron persis dengan www)
//        web-tradecanvas/dist/     (server lokal / tes Playwright)
// www dibersihkan dulu; backup 1.8.0 ada di luar repo, jadi aman.
import { build } from 'esbuild';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const www = join(here, '..', 'app', 'src', 'main', 'assets', 'www');
const dist = join(here, 'dist');
const webStatic = join(here, '..', 'web', 'static');

for (const out of [dist, www, webStatic]) {
  mkdirSync(out, { recursive: true });
  for (const n of readdirSync(out)) rmSync(join(out, n), { recursive: true, force: true });
}

await build({
  entryPoints: [join(here, 'src', 'main.js')],
  bundle: true,
  minify: true,
  format: 'esm',
  splitting: true,
  outdir: dist,
  entryNames: 'main',
  logLevel: 'info',
});

const html = readFileSync(join(here, 'src', 'index.html'), 'utf8')
  .replace('<script src="bundle.js">', '<script type="module" src="main.js">');
writeFileSync(join(dist, 'index.html'), html);
cpSync(join(here, 'src', 'style.css'), join(dist, 'style.css'));

// Atribusi MIT TradeCanvas wajib ikut di aplikasi.
const licSrc = join(here, 'node_modules', '@tradecanvas', 'chart', 'LICENSE');
if (!existsSync(licSrc)) throw new Error('LICENSE TradeCanvas tidak ditemukan: ' + licSrc);
mkdirSync(join(dist, 'licenses'), { recursive: true });
cpSync(licSrc, join(dist, 'licenses', 'tradecanvas-LICENSE.txt'));

// Salin persis ke runtime APK + web/static (sinkron, diverifikasi QA).
cpSync(dist, www, { recursive: true });
cpSync(dist, webStatic, { recursive: true });
console.log('OK ->', www);
console.log('OK ->', webStatic);
console.log('OK ->', dist);
