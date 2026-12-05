'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const orders = require('../lib/orders');
const dates = require('../lib/dates');
const ledger = require('../lib/ledger');

function orderDb() {
  return {
    orders: [
      { id: 1, date: '15/03/2022' },
      { id: 2, date: '30/01/2022' },
      { id: 3, date: '28/12/2021' }
    ]
  };
}

function customerDb() {
  return {
    customers: [{
      id: 7,
      name: 'Meera',
      openingBalance: 0,
      totalBilled: 2432.01,
      totalSettled: 1200,
      balance: 1232.01
    }],
    settlements: [],
    nextSettlementId: 1
  };
}

test('CURRENT BEHAVIOUR: orders.list sorts mixed dates newest first by real date', () => {
  const result = orders.list(orderDb(), {});
  assert.deepEqual(result.map((order) => order.date), [
    '15/03/2022', '30/01/2022', '28/12/2021'
  ]);
});

test('CURRENT BEHAVIOUR: orders.list applies from date-picker filter chronologically', () => {
  const result = orders.list(orderDb(), { from: '2022-02-01' });
  assert.deepEqual(result.map((order) => order.date), ['15/03/2022']);
});

test('CURRENT BEHAVIOUR: orders.list applies to date-picker filter chronologically', () => {
  const result = orders.list(orderDb(), { to: '2022-02-28' });
  assert.deepEqual(result.map((order) => order.date), ['30/01/2022', '28/12/2021']);
});

test('CURRENT BEHAVIOUR: dates.normalizeDateKey converts date-picker input and leaves stored dates intact', () => {
  assert.equal(dates.normalizeDateKey('2022-03-15'), '15/03/2022');
  assert.equal(dates.normalizeDateKey(' 15/03/2022 '), '15/03/2022');
  assert.equal(dates.normalizeDateKey(''), '');
});

test('CURRENT BEHAVIOUR: numeric settlement amount updates Meera to ₹732.01', () => {
  const db = customerDb();
  const result = ledger.recordSettlement(db, 7, 500, 'cash', 'payment');
  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('CURRENT BEHAVIOUR: string settlement amount is treated as a number', () => {
  const db = customerDb();
  const result = ledger.recordSettlement(db, 7, '500', 'cash', 'payment');
  assert.equal(result.ok, true);
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(result.settlement.amount, 500);
});

test('CURRENT BEHAVIOUR: zero settlement amount is rejected without changing customer', () => {
  const db = customerDb();
  const result = ledger.recordSettlement(db, 7, 0);
  assert.equal(result.ok, false);
  assert.equal(result.error, 'Settlement amount must be greater than zero');
  assert.equal(db.customers[0].totalSettled, 1200);
  assert.equal(db.settlements.length, 0);
});

test('CURRENT BEHAVIOUR: negative settlement amount is rejected without changing customer', () => {
  const db = customerDb();
  const result = ledger.recordSettlement(db, 7, -25);
  assert.equal(result.ok, false);
  assert.equal(result.error, 'Settlement amount must be greater than zero');
  assert.equal(db.customers[0].totalSettled, 1200);
  assert.equal(db.settlements.length, 0);
});

test('CURRENT BEHAVIOUR: non-numeric settlement amount is rejected without corrupting totals', () => {
  const db = customerDb();
  const result = ledger.recordSettlement(db, 7, 'not-money');
  assert.equal(result.ok, false);
  assert.equal(result.error, 'Settlement amount must be greater than zero');
  assert.equal(db.customers[0].totalSettled, 1200);
  assert.equal(db.customers[0].balance, 1232.01);
  assert.equal(db.settlements.length, 0);
});
