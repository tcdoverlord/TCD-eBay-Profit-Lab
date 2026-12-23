'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const inventory = require('../inventory-api');
const autoStock = require('../auto-stock');

test('normalizes stable inventory identifiers', () => {
  assert.equal(inventory.id('TCD-000123'), '123');
  assert.equal(inventory.id('123'), '123');
  assert.throws(() => inventory.id('0'));
  assert.throws(() => inventory.id('../1'));
});

test('rejects invalid stock adjustments', () => {
  assert.throws(() => inventory.integer(1.5));
  assert.throws(() => inventory.integer(Number.MAX_SAFE_INTEGER));
});

test('automatic stock policy excludes invalid, refunded and zero-total sales', () => {
  assert.equal(autoStock.eligible({ qty: 1, item: '123', ebay: { 'Total Price': '15.00' } }), true);
  assert.equal(autoStock.eligible({ qty: 0, item: '123' }), false);
  assert.equal(autoStock.eligible({ qty: 1, item: '123', refund: 1 }), false);
  assert.equal(autoStock.eligible({ qty: 1, item: '123', ebay: { 'Total Price': '0.00' } }), false);
});
