'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { estimate, estimateBatch, allocateCents } = require('../sales-estimates');

function state(items) {
  return {
    rows: items.map(item => ({
      'Item number': item.id,
      'Variation details': '',
      'Purchase cost USD': '1.00',
      'Supplier shipping USD': '0',
      'Scenario fee rate percent': '',
      'Scenario ad fee percent': '',
      'Scenario fixed fee USD': '',
      'Scenario extra cost USD': '',
      'Scenario sales tax percent': ''
    })),
    settings: { fee: 13.6, ad: 0, fixed: 0.40, extra: 0, tax: 0 }
  };
}

function sale(id, revenue, order = 'ORDER-1', pending = true) {
  return {
    id,
    payload: {
      order, item: id, qty: 1, revenue, shipping: 0, pending,
      ebay: { 'Variation Details': '', 'Sold Via Promoted Listings': 'no', 'Total Price': (revenue / 100).toFixed(2) }
    }
  };
}

test('single-line order includes one fixed order fee', () => {
  const result = estimate(sale('A', 1000).payload, state([{ id: 'A' }]));
  assert.equal(result.fees, 176); // 13.6% of $10 plus $0.40
});

test('explicit promoted listing attribution applies configured ad estimate', () => {
  const record = sale('A', 1000);
  record.payload.ebay['Sold Via Promoted Listings'] = 'Yes';
  const data = state([{ id: 'A' }]);
  data.settings.ad = 5;
  assert.equal(estimate(record.payload, data).ads, 50);
});

test('explicit non-promoted attribution applies no ad estimate', () => {
  const record = sale('A', 1000);
  record.payload.ebay['Sold Via Promoted Listings'] = 'No';
  const data = state([{ id: 'A' }]);
  data.settings.ad = 5;
  assert.equal(estimate(record.payload, data).ads, 0);
});

test('blank or unknown promoted attribution leaves the sale unestimated', () => {
  const data = state([{ id: 'A' }]);
  data.settings.ad = 5;
  for (const value of ['', 'unknown', 'maybe']) {
    const record = sale('A', 1000);
    record.payload.ebay['Sold Via Promoted Listings'] = value;
    assert.equal(estimate(record.payload, data), null, value || '(blank)');
  }
});

test('manual sale without eBay attribution retains configured scenario ad estimate', () => {
  const record = sale('A', 1000);
  delete record.payload.ebay;
  const data = state([{ id: 'A' }]);
  data.settings.ad = 5;
  assert.equal(estimate(record.payload, data).ads, 50);
});

test('multi-line order allocates one fixed fee across all lines', () => {
  const records = [sale('A', 1000), sale('B', 1000)];
  const results = estimateBatch(records, state([{ id: 'A' }, { id: 'B' }]));
  assert.equal(results[0].estimate.fees, 156);
  assert.equal(results[1].estimate.fees, 156);
  assert.equal(results.reduce((sum, row) => sum + row.estimate.fees, 0), 312);
});

test('fixed fee allocation follows line fee-base weights and preserves every cent', () => {
  assert.deepEqual(allocateCents(40, [1000, 3000]), [10, 30]);
  const records = [sale('A', 1000), sale('B', 3000)];
  const results = estimateBatch(records, state([{ id: 'A' }, { id: 'B' }]));
  assert.deepEqual(results.map(row => row.estimate.fees), [146, 438]);
  assert.equal(results.reduce((sum, row) => sum + row.estimate.fees, 0), 584);
});

test('mixed reconciled and pending order lines are left unestimated', () => {
  const records = [sale('A', 1000, 'ORDER-1', true), sale('B', 1000, 'ORDER-1', false)];
  const results = estimateBatch(records, state([{ id: 'A' }, { id: 'B' }]));
  assert.equal(results[0].estimate, null);
  assert.equal(results[1].estimate, null);
});

test('ambiguous product matching does not invent an estimate', () => {
  const record = sale('A', 1000);
  const data = state([{ id: 'A' }, { id: 'A' }]);
  assert.equal(estimate(record.payload, data), null);
});
