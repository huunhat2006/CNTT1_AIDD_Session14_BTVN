import assert from 'node:assert/strict';
import {test} from 'node:test';
import {calculateOrderTotal} from '../src/pricing.js';

test('normal order pricing without and with 5kg bulk discount', () => {
  assert.equal(calculateOrderTotal('wash', 3, false), 45000);
  assert.equal(calculateOrderTotal('wash_dry', 4.9, false), 98000);
  assert.equal(calculateOrderTotal('wash_dry', 5, false), 90000);
  assert.equal(calculateOrderTotal('wash_iron', 5, false), 135000);
});

test('express order pricing applies 30% surcharge after bulk discount', () => {
  assert.equal(calculateOrderTotal('wash_dry', 3, true), 78000);
  assert.equal(calculateOrderTotal('wash_dry', 5, true), 117000);
  assert.equal(calculateOrderTotal('wash', 5, true), 87750);
});

test('invalid weight or unknown service returns zero', () => {
  assert.equal(calculateOrderTotal('wash', 0, true), 0);
  assert.equal(calculateOrderTotal('wash', -2, false), 0);
  assert.equal(calculateOrderTotal('unknown', 5, true), 0);
});
