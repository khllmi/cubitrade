import { test } from 'node:test';
import assert from 'node:assert/strict';
import { migrateDefaultTheme, resolveAppSettings } from '../src/lib/constants/defaults';

const upgrade = (saved: any) => migrateDefaultTheme(resolveAppSettings(saved), saved);

test('pemasangan baru memakai tema cubitrade', () => {
  assert.equal(upgrade(null).themePreset, 'cubitrade');
});

test('pemasangan lama dengan tema bawaan signature pindah satu kali', () => {
  const moved = upgrade({ themePreset: 'signature', chartThemePreset: 'signature', gridMode: 'normal' });
  assert.equal(moved.themePreset, 'cubitrade');
  assert.equal(moved.chartThemePreset, 'cubitrade');
  assert.equal(moved.gridMode, 'hidden');
  // Pilihan kembali ke signature sesudahnya harus dihormati
  assert.equal(upgrade({ ...moved, themePreset: 'signature' }).themePreset, 'signature');
});

test('tema yang sengaja dipilih tidak diubah', () => {
  assert.equal(upgrade({ themePreset: 'binance', gridMode: 'normal' }).themePreset, 'binance');
});
