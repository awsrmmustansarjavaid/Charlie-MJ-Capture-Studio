import { fileURLToPath } from 'node:url';
import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const manifest = JSON.parse(await readFile(path.join(root, 'manifest.json'), 'utf8'));
const errors = [];
if (manifest.manifest_version !== 3) errors.push('manifest_version must be 3');
if (!/^\d+(\.\d+){0,3}$/.test(manifest.version)) errors.push('manifest version is invalid');
if (manifest.permissions?.includes('nativeMessaging')) errors.push('Native Messaging is not part of this Chrome-only project');

async function walk(directory, prefix = '') {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    if (['.git', 'node_modules', 'dist'].includes(entry.name)) continue;
    const relative = path.posix.join(prefix, entry.name);
    if (entry.isDirectory()) files.push(...await walk(path.join(directory, entry.name), relative));
    else files.push(relative);
  }
  return files;
}

const files = await walk(root);
const javascriptFiles = files.filter((file) => file.endsWith('.js') || file.endsWith('.mjs'));
for (const file of javascriptFiles) {
  const result = spawnSync(process.execPath, ['--check', path.join(root, file)], { encoding: 'utf8' });
  if (result.status !== 0) errors.push(`${file}: ${result.stderr || result.stdout}`);
}

for (const required of ['manifest.json', 'background.js', 'popup.html', 'popup.js', 'studio.html', 'studio.js', 'offscreen.html', 'offscreen.js', 'options.html', 'options.js']) {
  try { await stat(path.join(root, required)); } catch { errors.push(`Missing required file: ${required}`); }
}
for (const [size, file] of Object.entries(manifest.icons || {})) {
  try { await stat(path.join(root, file)); } catch { errors.push(`Missing icon ${size}: ${file}`); }
}

// Verify that local script and stylesheet references in HTML resolve to files.
for (const htmlFile of files.filter((file) => file.endsWith('.html'))) {
  const html = await readFile(path.join(root, htmlFile), 'utf8');
  const references = [
    ...[...html.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi)].map((match) => match[1]),
    ...[...html.matchAll(/<link\b[^>]*\bhref=["']([^"']+\.css)["']/gi)].map((match) => match[1])
  ];
  for (const reference of references) {
    if (/^(https?:|data:|chrome-extension:)/i.test(reference)) continue;
    const target = path.resolve(root, path.dirname(htmlFile), reference);
    if (!target.startsWith(root + path.sep) && target !== root) errors.push(`${htmlFile}: unsafe local reference ${reference}`);
    else { try { await stat(target); } catch { errors.push(`${htmlFile}: missing local reference ${reference}`); } }
  }
}

if (errors.length) {
  console.error(`Validation failed:\n- ${errors.join('\n- ')}`);
  process.exit(1);
}
console.log(`Validation passed: Manifest V3 ${manifest.version}; checked ${javascriptFiles.length} JavaScript files and local HTML references.`);
console.log('Browser capture fidelity, media codecs and source-picker behavior still require manual Chrome testing.');
