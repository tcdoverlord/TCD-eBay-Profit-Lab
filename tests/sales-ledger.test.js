'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const sales = require('../sales-ledger');

const valid = {
  order: 'ORDER-1', item: '1234567890', title: 'Test item', date: '2026-12-23',
  qty: 2, revenue: 40, shipping: 5, cost: 12, supplierShipping: 3,
  fees: 6, ads: 1, other: 2, refund: 0, reserve: 25, notes: ''
};

test('normalizes monetary inputs to integer cents', () => {
  const row = sales.normalize(valid);
  assert.equal(row.revenue, 4000);
  assert.equal(row.shipping, 500);
  assert.equal(row.qty, 2);
});

test('rejects invalid dates, quantities and negative money', () => {
  assert.throws(() => sales.normalize({ ...valid, date: '2026-02-30' }));
  assert.throws(() => sales.normalize({ ...valid, qty: 0 }));
  assert.throws(() => sales.normalize({ ...valid, fees: -0.01 }));
});

test('computes gross, profit, reserve and take-home in cents', () => {
  const row = sales.normalize(valid);
  assert.deepEqual(sales.totals(row), {
    gross: 4500, profit: 1500, tax: 375, net: 1125
  });
});

test('does not reserve tax against a loss', () => {
  const row = sales.normalize({ ...valid, cost: 100, supplierShipping: 10 });
  const result = sales.totals(row);
  assert.ok(result.profit < 0);
  assert.equal(result.tax, 0);
  assert.equal(result.net, result.profit);
});
