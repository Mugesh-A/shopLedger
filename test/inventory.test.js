'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var inventory = require('../lib/inventory');
var orders = require('../lib/orders');

test('FIXED BEHAVIOUR: check allows buying the last sellable unit', function () {
  var products = [{ id: 1, name: 'Rice', stock: 1, reserved: 0 }];

  assert.deepEqual(inventory.check(products, [{ id: 1, qty: 1 }]), { ok: true });
});

test('CURRENT BEHAVIOUR: check rejects a quantity above the sellable stock', function () {
  var products = [{ id: 1, name: 'Rice', stock: 1, reserved: 0 }];

  assert.deepEqual(inventory.check(products, [{ id: 1, qty: 2 }]), {
    ok: false,
    msg: 'Rice is out of stock (1 sellable available)'
  });
});

test('CURRENT BEHAVIOUR: check accepts a zero quantity when one unit is sellable', function () {
  var products = [{ id: 1, name: 'Rice', stock: 1, reserved: 0 }];

  assert.deepEqual(inventory.check(products, [{ id: 1, qty: 0 }]), { ok: true });
});

test('FIXED BEHAVIOUR: stock 4 with 3 reserved allows selling the one sellable unit', function () {
  var products = [{ id: 1, name: 'Rice', stock: 4, reserved: 3 }];

  assert.deepEqual(inventory.check(products, [{ id: 1, qty: 1 }]), { ok: true });
});

test('FIXED BEHAVIOUR: cancelling a pending order restores stock from route-shaped line items', function () {
  var product = { id: 1, name: 'Rice', stock: 8, reserved: 2 };
  var db = {
    products: [product],
    orders: [{
      id: 7,
      status: 'pending',
      paymentMode: 'cash',
      total: 10,
      items: [{ id: product.id, sku: 'RICE-1', name: product.name, hsn: '1006', price: 10, qty: 3 }]
    }]
  };
  var beforeOrder = { stock: product.stock, reserved: product.reserved };

  inventory.reserve(db.products, db.orders[0].items);
  var afterReserve = { stock: product.stock, reserved: product.reserved };
  var result = orders.cancel(db, 7, 'test cancellation');
  var afterCancel = { stock: product.stock, reserved: product.reserved };

  assert.deepEqual(beforeOrder, { stock: 8, reserved: 2 });
  assert.deepEqual(afterReserve, { stock: 5, reserved: 2 });
  assert.equal(result.ok, true);
  assert.equal(result.order.status, 'cancelled');
  assert.deepEqual(afterCancel, { stock: 8, reserved: 2 });
});

test('FIXED BEHAVIOUR: check allows exactly sellable stock and rejects more', function () {
  var products = [{ id: 1, name: 'Rice', stock: 1, reserved: 0 }];

  assert.deepEqual(inventory.check(products, [{ id: 1, qty: 1 }]), { ok: true });
  assert.equal(inventory.check(products, [{ id: 1, qty: 2 }]).ok, false);
  assert.equal(inventory.check(products, [{ id: 1, qty: 1 }, { id: 1, qty: 1 }]).ok, false);
});

test('FIXED BEHAVIOUR: cancelling a pending order restores stock exactly once', function () {
  var product = { id: 1, name: 'Rice', stock: 8, reserved: 2 };
  var db = {
    products: [product],
    orders: [{
      id: 8,
      status: 'pending',
      paymentMode: 'cash',
      total: 10,
      items: [{ id: product.id, sku: 'RICE-1', name: product.name, hsn: '1006', price: 10, qty: 3 }]
    }]
  };

  inventory.reserve(db.products, db.orders[0].items);
  assert.deepEqual({ stock: product.stock, reserved: product.reserved }, { stock: 5, reserved: 2 });
  assert.equal(orders.cancel(db, 8, 'test cancellation').ok, true);
  assert.deepEqual({ stock: product.stock, reserved: product.reserved }, { stock: 8, reserved: 2 });
  assert.equal(orders.cancel(db, 8, 'repeat cancellation').ok, false);
  assert.deepEqual({ stock: product.stock, reserved: product.reserved }, { stock: 8, reserved: 2 });
});
