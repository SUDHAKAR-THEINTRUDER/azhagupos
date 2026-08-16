import test from 'node:test';
import assert from 'node:assert/strict';
import { resolveNextInvoiceNumber, getNextInvoiceId } from './invoiceCounter.js';

test('resolveNextInvoiceNumber keeps remote value above 1', () => {
  assert.equal(resolveNextInvoiceNumber(9), 9);
  assert.equal(resolveNextInvoiceNumber(0), 1);
  assert.equal(resolveNextInvoiceNumber(null), 1);
});

test('getNextInvoiceId returns the expected invoice label from the next counter', () => {
  assert.equal(getNextInvoiceId(1), 'AAM001');
  assert.equal(getNextInvoiceId(12), 'AAM012');
});
