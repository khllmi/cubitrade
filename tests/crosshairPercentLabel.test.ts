import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatPercentToTarget } from '../src/lib/services/crosshairPercentLabel';

test('persentase dihitung dari harga terakhir ke harga yang disentuh', () => {
  assert.equal(formatPercentToTarget(0.06228, 0.05461), '+14.05%');
  assert.equal(formatPercentToTarget(0.04514, 0.05465), '-17.40%');
  assert.equal(formatPercentToTarget(0.05461, 0.05461), '0.00%');
  assert.equal(formatPercentToTarget(99.9999, 100), '0.00%');
});
test('harga terakhir yang tidak sah tidak menghasilkan angka', () => {
  assert.equal(formatPercentToTarget(1, 0), null);
  assert.equal(formatPercentToTarget(NaN, 1), null);
});
