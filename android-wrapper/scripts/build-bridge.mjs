import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const appRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));
const webRoot = resolve(appRoot, 'www');

await build({
  entryPoints: [resolve(appRoot, 'src/android-back.js')],
  bundle: true,
  platform: 'browser',
  format: 'iife',
  target: ['es2020'],
  outfile: resolve(webRoot, 'android-back.js'),
  minify: true,
});

for (const library of ['emam-kazim', 'emam-bagher-emam-sadegh']) {
  const htmlPath = resolve(webRoot, library, 'index.html');
  const html = readFileSync(htmlPath, 'utf8');
  if (html.includes('android-back.js')) continue;
  if (!html.includes('</body>')) {
    throw new Error(`Cannot inject Android back bridge: missing </body> in ${htmlPath}`);
  }
  writeFileSync(
    htmlPath,
    html.replace('</body>', '  <script src="../android-back.js"></script>\n</body>'),
  );
  console.log(`Injected Android Back bridge into ${library}`);
}
