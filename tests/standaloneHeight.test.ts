import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveStandaloneHeight } from '../src/lib/utils/mobilePlatform';

const iphone = { isStandalone: true, innerWidth: 393, innerHeight: 793, screenWidth: 393, screenHeight: 852 };

test('potret Home Screen memakai tinggi layar penuh', () => {
  assert.equal(resolveStandaloneHeight(iphone), 852);
});
test('lanskap memakai sisi pendek layar', () => {
  assert.equal(resolveStandaloneHeight({ ...iphone, innerWidth: 852, innerHeight: 393 }), null);
  assert.equal(resolveStandaloneHeight({ ...iphone, innerWidth: 852, innerHeight: 373 }), 393);
});
test('tab Safari dan viewport yang sudah penuh tidak diubah', () => {
  assert.equal(resolveStandaloneHeight({ ...iphone, isStandalone: false }), null);
  assert.equal(resolveStandaloneHeight({ ...iphone, innerHeight: 852 }), null);
});
