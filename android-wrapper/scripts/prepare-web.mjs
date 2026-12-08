import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = dirname(fileURLToPath(import.meta.url));
const appRoot = resolve(scriptDir, '..');
const firstSite = resolve(appRoot, '..');
const secondSite = resolve(process.env.SECOND_SITE_DIR || resolve(appRoot, '../../emam-bagher-emam-sadegh'));
const webRoot = resolve(appRoot, 'www');

const required = ['index.html', 'css', 'js', 'fonts'];
function validateSite(sitePath, label) {
  for (const item of required) {
    if (!existsSync(resolve(sitePath, item))) {
      throw new Error(`${label}: missing required source ${item} at ${sitePath}`);
    }
  }
}

function copySite(source, destination, label) {
  validateSite(source, label);
  mkdirSync(destination, { recursive: true });
  for (const item of [...required, 'favicon.svg']) {
    const from = resolve(source, item);
    if (existsSync(from)) {
      cpSync(from, resolve(destination, item), { recursive: true, force: true });
    }
  }
  console.log(`Prepared ${label}: ${destination}`);
}

validateSite(firstSite, 'Emam Kazim site');
validateSite(secondSite, 'Emam Baqer/Sadeq site');

rmSync(webRoot, { recursive: true, force: true });
mkdirSync(webRoot, { recursive: true });
cpSync(resolve(appRoot, 'app-shell/index.html'), resolve(webRoot, 'index.html'));

copySite(firstSite, resolve(webRoot, 'emam-kazim'), 'Emam Kazim');
copySite(secondSite, resolve(webRoot, 'emam-bagher-emam-sadegh'), 'Emam Baqer/Sadeq');

console.log('Offline web bundle prepared. No runtime network source is configured.');
