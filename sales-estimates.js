'use strict';

const num = value => value == null || String(value).trim() === ''
  ? null
  : Number.isFinite(Number(value)) && Number(value) >= 0 ? Number(value) : null;

function match(payload, rows) {
  const candidates = rows.filter(row =>
    payload.item && String(row['Item number']).trim() === String(payload.item).trim()
  );
  const exact = candidates.filter(row =>
    String(row['Variation details'] || '').trim() ===
    String(payload.ebay?.['Variation Details'] || '').trim()
  );
  return exact.length === 1 ? exact[0] : candidates.length === 1 ? candidates[0] : null;
}

function inputs(payload, state) {
  const row = match(payload, state.rows);
  if (!row) return null;
  const get = (key, setting) => num(row[key]) ?? num(state.settings?.[setting]);
  const cost = num(row['Purchase cost USD']);
  const supplierShipping = num(row['Supplier shipping USD']);
  const fee = get('Scenario fee rate percent', 'fee');
  const ad = get('Scenario ad fee percent', 'ad');
  const fixed = get('Scenario fixed fee USD', 'fixed');
  const extra = get('Scenario extra cost USD', 'extra');
  const tax = get('Scenario sales tax percent', 'tax');
  if ([cost, supplierShipping, fee, ad, fixed, extra, tax].some(value => value === null) ||
      [fee, ad, tax].some(value => value > 100)) return null;

  const gross = payload.revenue + payload.shipping;
  const actualTaxText = String(payload.ebay?.['eBay Collected Tax'] ?? '').replace(/[$,]/g, '');
  const actualTax = actualTaxText.trim() ? num(actualTaxText) : null;
  const taxCents = actualTax === null ? Math.round(gross * tax / 100) : Math.round(actualTax * 100);
  const feeBase = gross + taxCents;
  const reported = String(payload.ebay?.['Total Price'] ?? '').replace(/[$,]/g, '');
  if (reported.trim() && Number(reported) === 0 && gross > 0) return null;
  return { cost, supplierShipping, fee, ad, fixed, extra, tax, feeBase };
}

function estimate(payload, state, options = {}) {
  if (!payload.pending) return null;
  const values = inputs(payload, state);
  if (!values) return null;
  const fixedCents = options.fixedCents ?? Math.round(values.fixed * 100);
  const hasPromotedAttribution = payload.ebay &&
    Object.prototype.hasOwnProperty.call(payload.ebay, 'Sold Via Promoted Listings');
  const promoted = String(payload.ebay?.['Sold Via Promoted Listings'] ?? '').trim().toLowerCase();
  // eBay report rows must explicitly say yes or no. Unknown attribution makes
  // the estimate incomplete; manual sales without an eBay report keep scenario behavior.
  if (hasPromotedAttribution && promoted !== 'yes' && promoted !== 'no') return null;
  const ads = hasPromotedAttribution
    ? (promoted === 'yes' ? Math.round(values.feeBase * values.ad / 100) : 0)
    : Math.round(values.feeBase * values.ad / 100);
  return {
    cost: Math.round(values.cost * 100) * payload.qty,
    supplierShipping: Math.round(values.supplierShipping * 100) * payload.qty,
    fees: Math.round(values.feeBase * values.fee / 100) + fixedCents,
    ads,
    other: Math.round(values.extra * 100) * payload.qty,
    refund: 0
  };
}

// Largest-remainder allocation ensures order-level fixed fees are charged exactly once.
function allocateCents(total, weights) {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (!weights.length || sum <= 0) return weights.map((_, index) => index === 0 ? total : 0);
  const raw = weights.map(weight => total * weight / sum);
  const allocated = raw.map(Math.floor);
  let remainder = total - allocated.reduce((a, b) => a + b, 0);
  const order = raw.map((value, index) => ({ index, fraction: value - allocated[index] }))
    .sort((a, b) => b.fraction - a.fraction || a.index - b.index);
  for (let i = 0; i < remainder; i++) allocated[order[i].index]++;
  return allocated;
}

function estimateBatch(records, state) {
  const result = new Map();
  const groups = new Map();
  for (const record of records) {
    const payload = record.payload;
    if (!payload.pending) {
      result.set(record.id, null);
      continue;
    }
    const key = String(payload.order || record.id);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(record);
  }

  for (const group of groups.values()) {
    // If some order lines have already been reconciled, their actual fee entry may
    // already contain the fixed order fee. Check before the single-line fast path:
    // a single pending line may still belong to a multi-line, partly reconciled order.
    const orderKey = String(group[0].payload.order || group[0].id);
    const allOrderLines = records.filter(record =>
      String(record.payload.order || record.id) === orderKey
    );
    if (allOrderLines.some(record => !record.payload.pending)) {
      for (const record of group) result.set(record.id, null);
      continue;
    }

    if (group.length === 1) {
      const record = group[0];
      result.set(record.id, estimate(record.payload, state));
      continue;
    }

    const details = group.map(record => inputs(record.payload, state));
    if (details.some(value => !value)) {
      for (const record of group) result.set(record.id, null);
      continue;
    }
    const fixed = details.map(value => Math.round(value.fixed * 100));
    if (fixed.some(value => value !== fixed[0])) {
      for (const record of group) result.set(record.id, null);
      continue;
    }
    const allocations = allocateCents(fixed[0], details.map(value => Math.max(0, value.feeBase)));
    group.forEach((record, index) => {
      result.set(record.id, estimate(record.payload, state, { fixedCents: allocations[index] }));
    });
  }
  return records.map(record => ({ id: record.id, estimate: result.get(record.id) ?? null }));
}

async function route(planning, sales, req, reply, url) {
  if (url !== '/api/sales/estimates' || req.method !== 'GET') return false;
  const state = (await planning.query('SELECT payload FROM lab_state WHERE id=1')).rows[0].payload;
  const records = (await sales.query('SELECT id,payload FROM lab_sales')).rows;
  reply(200, estimateBatch(records, state));
  return true;
}

module.exports = { match, estimate, estimateBatch, allocateCents, route };
