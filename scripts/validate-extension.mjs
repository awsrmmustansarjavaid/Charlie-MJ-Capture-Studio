import { fileURLToPath } from 'node:url';
import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
const root = path.resolve(fileURLToPath(new URL('..', import.meta.url)));
const manifest = JSON.parse(await readFile(path.join(root, 'manifest.json'), 'utf8'));
const errors = [];
if (manifest.manifest_version !== 3) errors.push('manifest_version must be 3');
if (!/^\d+(\.\d+){0,3}$/.test(manifest.version)) errors.push('manifest version is not a valid Chrome version');
for (const file of ['background.js','popup.js','studio.js','studio-tools.js','studio-recorder.js','rec-timer.js','offscreen.js','options.js']) {
  const result = spawnSync(process.execPath, ['--check', path.join(root,file)], { encoding:'utf8' });
  if (result.status !== 0) errors.push(`${file}: ${result.stderr || result.stdout}`);
}
for (const file of ['popup.html','studio.html','options.html','offscreen.html']) {
  try { await stat(path.join(root,file)); } catch { errors.push(`Missing ${file}`); }
}
for (const [size, file] of Object.entries(manifest.icons || {})) {
  try { await stat(path.join(root,file)); } catch { errors.push(`Missing icon ${size}: ${file}`); }
}
async function walk(dir, prefix = '') {
  const entries = await readdir(dir, { withFileTypes: true });
  const found = [];
  for (const entry of entries) {
    const rel = path.posix.join(prefix, entry.name);
    if (entry.isDirectory()) found.push(...await walk(path.join(dir, entry.name), rel));
    else found.push(rel);
  }
  return found;
}
const files = await walk(root);
if (files.some(f => f.endsWith('.sln') || f.includes('src/desktop/') || f.includes('installer/windows/') || f.toLowerCase().includes('nativehost'))) errors.push('A desktop/native-host artifact was found in the Chrome-only repository');
if (manifest.permissions?.includes('nativeMessaging')) errors.push('Native Messaging permission must not be included');
if (errors.length) { console.error('Validation failed:\n- '+errors.join('\n- ')); process.exit(1); }
console.log(`Validation passed: Manifest V3 ${manifest.version}; JavaScript syntax and required extension files are present.`);
console.log('Note: browser interaction, capture fidelity and recording still require manual Chrome testing.');
