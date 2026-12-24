import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { resolveStandaloneHeight } from '../src/lib/utils/mobilePlatform';

const screen = { screenWidth: 396, screenHeight: 859 };

test('potret memakai tinggi layar penuh', () => {
  assert.equal(resolveStandaloneHeight({ ...screen, innerWidth: 396 }), 859);
});
test('lanskap memakai sisi pendek layar', () => {
  assert.equal(resolveStandaloneHeight({ ...screen, innerWidth: 859 }), 396);
});
test('tinggi tidak bergantung pada innerHeight yang berubah-ubah di iOS', () => {
  const page = fs.readFileSync('src/routes/+page.svelte', 'utf8');
  const call = page.slice(page.indexOf('const height = resolveStandaloneHeight('), page.indexOf("setProperty('--app-height'"));
  assert.ok(call.length > 0 && !call.includes('innerHeight'));
});
