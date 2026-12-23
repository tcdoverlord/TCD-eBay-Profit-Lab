'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const estimates = require('../sales-estimates');

const state = {
  rows: [{
    'Item number': '1234567890', 'Variation details': 'Blue',
    'Purchase cost USD': '10.00', 'Supplier shipping USD': '2.00',
    'Scenario fee rate percent': '13.6', 'Scenario ad fee percent': '0',
    'Scenario fixed fee USD': '0.40', 'Scenario extra cost USD': '1.00',
    'Scenario sales tax percent': '7'
  }],
  settings: {}
};
const sale = {
  pending: true, item: '1234567890', qty: 2, revenue: 5000, shipping: 800,
  ebay: { 'Variation Details': 'Blue', 'eBay Collected Tax': '4.06', 'Sold Via Promoted Listings': 'no' }
};

test('matches exact item variation and estimates costs in cents', () => {
  assert.deepEqual(estimates.estimate(sale, state), {
    cost: 2000, supplierShipping: 400, fees: 1194, ads: 0, other: 200, refund: 0
  });
});

test('returns null when item or variation is ambiguous', () => {
  assert.equal(estimates.estimate({ ...sale, item: 'missing' }, state), null);
  const duplicate = { ...state, rows: [...state.rows, { ...state.rows[0] }] };
  assert.equal(estimates.estimate({ ...sale, ebay: { ...sale.ebay, 'Variation Details': 'unknown' } }, duplicate), null);
});

test('does not estimate a sale already reconciled', () => {
  assert.equal(estimates.estimate({ ...sale, pending: false }, state), null);
});
