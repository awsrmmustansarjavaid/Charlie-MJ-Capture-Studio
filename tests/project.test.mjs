import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');

test('manifest is Chrome Manifest V3 release 2.0.0', async () => {
  const manifest = JSON.parse(await readFile(resolve(root, 'manifest.json'), 'utf8'));
  assert.equal(manifest.manifest_version, 3);
  assert.equal(manifest.version, '2.0.0');
  assert.ok(manifest.permissions.includes('offscreen'));
});

test('video and documentation workspaces are wired into Studio', async () => {
  const html = await readFile(resolve(root, 'studio.html'), 'utf8');
  assert.match(html, /id="view-video"/);
  assert.match(html, /id="view-docs"/);
  assert.match(html, /src\/video-editor\/video-tools\.js/);
  assert.match(html, /src\/documentation\/document-builder\.js/);
});

test('feature matrix documents browser restrictions and future scope', async () => {
  const matrix = await readFile(resolve(root, 'docs/FEATURE-CHECKLIST.md'), 'utf8');
  assert.match(matrix, /Restricted/);
  assert.match(matrix, /Planned/);
  assert.match(matrix, /Phase 6/);
});
