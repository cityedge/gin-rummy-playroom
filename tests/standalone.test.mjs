import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { buildStandalone } from '../scripts/build-standalone.mjs';

test('standalone game includes the full project license', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'gin-license-'));
  const license = (await readFile(new URL('../LICENSE', import.meta.url), 'utf8')).trim();
  assert.match(license, /^MIT License/);
  assert.ok(license.includes('Copyright (c) 2026 cityedge'));
  const {path} = await buildStandalone(join(folder,'gin_rummy.html'));
  const html = await readFile(path,'utf8');
  assert.ok(html.includes(`<!--\n${license}\n-->`));
  assert.match(html.slice(0, 1024), /<meta charset="utf-8">/i);
  const pkg=JSON.parse(await readFile(new URL('../package.json', import.meta.url),'utf8'));
  assert.ok(html.includes(`<title>Gin Rummy Playroom v${pkg.version}</title>`));
  assert.ok(html.includes(`<small>v${pkg.version}</small>`));
});

test('standalone HTML builds reproducibly without external assets or runtime module imports', async () => {
  const folder = await mkdtemp(join(tmpdir(), 'gin-standalone-build-'));
  const a = await buildStandalone(join(folder, 'first.html'));
  const b = await buildStandalone(join(folder, 'second.html'));
  assert.equal(a.sha256, b.sha256);
  const html = await readFile(a.path, 'utf8');
  assert.doesNotMatch(html, /<script\b[^>]*\bsrc\s*=|<link\b[^>]*\bhref\s*=/i);
  assert.doesNotMatch(html, /type="module"/);
  assert.doesNotMatch(html, /id="club-entry"|\.\/dist\/gin_rummy\.html/);
  assert.match(html, /candidate-028/); assert.match(html, /candidate-202/);
  assert.match(html, /ツバキ/); assert.match(html, /Tsubaki/);
  assert.match(html, /data:image\/png;base64,/);
  assert.doesNotMatch(html, /\.\.\/\.\.\/assets\/characters/);
  assert.ok(a.bundledModules >= 10);
  assert.ok(!html.startsWith('\uFEFF'));
});
