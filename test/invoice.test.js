const test = require('node:test');
const assert = require('node:assert/strict');
const invoice = require('../lib/invoice');
const pricing = require('../lib/pricing');

function item(name, price, qty, hsn) {
  return { name, price, qty, hsn, gstRate: undefined };
}

const cases = [
  {
    name: 'CURRENT BEHAVIOUR: #1001 invoice uses 5% and 12% HSN slabs',
    order: {
      id: 1001,
      coupon: '',
      items: [
        item('A2 Gir Cow Ghee 500ml', 450, 1, '0405'),
        item('Unpolished Toor Dal 1kg', 165, 1, '0713')
      ]
    },
    checkout: { subtotal: 615, discount: 0, tax: 62.25, total: 677.25 },
    expected: { subtotal: 615, discount: 0, tax: 62.25, cgst: 31.13, sgst: 31.12, total: 677.25, gst: [12, 5] }
  },
  {
    name: 'CURRENT BEHAVIOUR: #1002 applies SAVE10 before GST',
    order: {
      id: 1002,
      coupon: 'SAVE10',
      items: [
        item('Indrayani Basmati Rice 5kg', 640, 1, '1006'),
        item('Cold-Pressed Sunflower Oil 1L', 190, 2, '1512')
      ]
    },
    checkout: { subtotal: 1020, discount: 102, tax: 45.9, total: 963.9 },
    expected: { subtotal: 1020, discount: 102, tax: 45.9, cgst: 22.95, sgst: 22.95, total: 963.9, gst: [5, 5] }
  },
  {
    name: 'CURRENT BEHAVIOUR: #1004 applies the SAVE10 maximum discount',
    order: {
      id: 1004,
      coupon: 'SAVE10',
      items: [item('Cold-Pressed Groundnut Oil 5L', 1120, 2, '1508')]
    },
    checkout: { subtotal: 2240, discount: 150, tax: 104.5, total: 2194.5 },
    expected: { subtotal: 2240, discount: 150, tax: 104.5, cgst: 52.25, sgst: 52.25, total: 2194.5, gst: [5] }
  },
  {
    name: 'CURRENT BEHAVIOUR: #1008 keeps matching checkout at 18%',
    order: {
      id: 1008,
      coupon: '',
      items: [
        item('Assam CTC Masala Chai 250g', 140, 1, '0902'),
        item('Kokum Sherbet Concentrate 750ml', 180, 2, '2106')
      ]
    },
    checkout: { subtotal: 500, discount: 0, tax: 90, total: 590 },
    expected: { subtotal: 500, discount: 0, tax: 90, cgst: 45, sgst: 45, total: 590, gst: [18, 18] }
  }
];

for (const scenario of cases) {
  test(scenario.name, () => {
    const checkout = pricing.computeTotals(scenario.order.items, scenario.order.coupon);
    const figures = invoice.computeInvoiceFigures(scenario.order);

    assert.deepEqual(
      { subtotal: checkout.subtotal, discount: checkout.discount, tax: checkout.tax, total: checkout.total },
      scenario.checkout
    );
    assert.deepEqual(
      {
        subtotal: figures.subtotal,
        discount: figures.discount,
        tax: figures.tax,
        cgst: figures.cgst,
        sgst: figures.sgst,
        total: figures.total,
        gst: figures.rows.map((row) => row.gstPercent)
      },
      scenario.expected
    );
  });
}

for (const scenario of cases) {
  test(`CURRENT BEHAVIOUR: invoice matches checkout totals and line GST for order ${scenario.order.id}`, () => {
    const checkout = pricing.computeTotals(scenario.order.items, scenario.order.coupon);
    const figures = invoice.computeInvoiceFigures(scenario.order);

    assert.deepEqual(
      { subtotal: figures.subtotal, discount: figures.discount, tax: figures.tax, cgst: figures.cgst, sgst: figures.sgst, total: figures.total },
      { subtotal: checkout.subtotal, discount: checkout.discount, tax: checkout.tax, cgst: checkout.cgst, sgst: checkout.sgst, total: checkout.total }
    );
    assert.deepEqual(
      figures.rows.map((row) => ({ gstPercent: row.gstPercent, lineTax: row.lineTax })),
      checkout.lines.map((line) => ({ gstPercent: line.gstPercent, lineTax: line.tax }))
    );
  });
}
