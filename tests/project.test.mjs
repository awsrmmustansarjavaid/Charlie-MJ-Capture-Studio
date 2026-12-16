import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');

test('manifest is Chrome Manifest V3 release 2.1.0', async () => {
  const manifest = JSON.parse(await readFile(resolve(root, 'manifest.json'), 'utf8'));
  assert.equal(manifest.manifest_version, 3);
  assert.equal(manifest.version, '2.1.0');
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


test('custom-area capture snapshots the clean active tab before drawing the selector', async () => {
  const background = await readFile(resolve(root, 'background.js'), 'utf8');
  const block = background.slice(background.indexOf('if (message.type === "CAPTURE_SELECTED_AREA")'), background.indexOf('if (message.type === "START_RECORDING")'));
  assert.ok(block.indexOf('chrome.tabs.captureVisibleTab') < block.indexOf('selectPageArea(tab.id)'), 'clean screenshot must be captured before the selection overlay is injected');
  assert.match(block, /chrome\.tabs\.get\(message\.tabId\)/);
  assert.match(block, /chrome\.tabs\.update\(tab\.id, \{ active: true \}\)/);
  assert.match(block, /OFFSCREEN_PROCESS_IMAGE/);
});

test('release workflow uploads the generated installable ZIP and publishes tagged releases', async () => {
  const workflow = await readFile(resolve(root, '.github/workflows/build-release.yml'), 'utf8');
  assert.match(workflow, /npm run package/);
  assert.match(workflow, /dist\/\*\.zip/);
  assert.match(workflow, /actions\/upload-artifact@v4/);
  assert.match(workflow, /contents: write/);
  assert.match(workflow, /gh release create/);
});
