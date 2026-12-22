'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const test = require('node:test');

function appContext() {
  const elements = new Map();
  const storage = new Map();
  const context = vm.createContext({
    console, setTimeout, clearTimeout,
    document: {
      readyState: 'loading',
      addEventListener() {},
      getElementById(id) {
        if (!elements.has(id)) elements.set(id, { value: '', textContent: '', classList: { toggle() {} }, removeAttribute() {} });
        return elements.get(id);
      }
    },
    window: { addEventListener() {} },
    navigator: { language: 'ht' },
    localStorage: {
      getItem: (key) => storage.get(key) || null,
      setItem: (key, value) => storage.set(key, value)
    }
  });
  vm.runInContext(fs.readFileSync(require.resolve('../i18n.js'), 'utf8'), context);
  vm.runInContext(fs.readFileSync(require.resolve('../app.js'), 'utf8'), context);
  vm.runInContext("db = defaultDb(); renderAll = () => {}; closeModal = () => {}; showToast = (message) => { globalThis.lastToast = message; };", context);
  return { context, elements, storage };
}

test('payments reduce the right debt and cannot exceed its balance', () => {
  const { context, elements } = appContext();
  vm.runInContext("db.debts.push({ id: 'd1', name: 'Jean', direction: 'owed', amount: 10, image: '', payments: [] });", context);
  for (const [id, value] of [['debtPaymentId', 'd1'], ['debtPaymentAmount', '2.35'], ['debtPaymentDate', '2026-12-01']]) {
    context.document.getElementById(id).value = value;
  }
  vm.runInContext('handleDebtPayment({ preventDefault() {} })', context);
  assert.equal(vm.runInContext('debtRemainingCents(db.debts[0])', context), 765);
  elements.get('debtPaymentAmount').value = '8';
  vm.runInContext('handleDebtPayment({ preventDefault() {} })', context);
  assert.equal(vm.runInContext('db.debts[0].payments.length', context), 1);
  assert.ok(context.lastToast);
});

test('debts and payment history survive sanitization; overpayments do not', () => {
  const { context } = appContext();
  const result = JSON.parse(vm.runInContext(`JSON.stringify(sanitizeDb({ debts: [
    { id: 'a', name: 'Marie', direction: 'owe', amount: 12.50, payments: [
      { id: 'p1', amount: 2.25, date: '2026-12-01' },
      { id: 'p2', amount: 50, date: '2026-12-02' }
    ] }
  ] }).debts)`, context));
  assert.equal(result.length, 1);
  assert.equal(result[0].payments.length, 1);
  assert.equal(result[0].payments[0].amount, 2.25);
  context.input = { debts: result };
  assert.equal(vm.runInContext('debtRemainingCents(sanitizeDb(input).debts[0])', context), 1025);
});

test('editing a debt cannot reduce the original amount below recorded payments', () => {
  const { context } = appContext();
  vm.runInContext("db.debts.push({ id: 'd1', name: 'Jean', direction: 'owe', amount: 10, image: '', payments: [{ id: 'p', amount: 5, date: '2026-12-01' }] });", context);
  for (const [id, value] of [['debtIdInput', 'd1'], ['debtNameInput', 'Jean'], ['debtDirectionInput', 'owe'], ['debtAmountInput', '4']]) {
    context.document.getElementById(id).value = value;
  }
  vm.runInContext('handleDebtSubmit({ preventDefault() {} })', context);
  assert.equal(vm.runInContext('db.debts[0].amount', context), 10);
  assert.ok(context.lastToast);
});

test('a failed local save does not leave a payment in memory', () => {
  const { context } = appContext();
  vm.runInContext("db.debts.push({ id: 'd1', name: 'Jean', direction: 'owe', amount: 10, image: '', payments: [] });", context);
  for (const [id, value] of [['debtPaymentId', 'd1'], ['debtPaymentAmount', '2'], ['debtPaymentDate', '2026-12-01']]) {
    context.document.getElementById(id).value = value;
  }
  context.localStorage.setItem = () => { throw new Error('storage full'); };
  vm.runInContext('handleDebtPayment({ preventDefault() {} })', context);
  assert.equal(vm.runInContext('db.debts[0].payments.length', context), 0);
  assert.ok(context.lastToast);
});

test('debt totals and last completed month summary use the correct records', () => {
  const { context } = appContext();
  vm.runInContext(`
    const previous = shiftMonth(getTodayISO().slice(0, 7), -1);
    db.expenses = [
      { amount: 25, kind: 'expense', date: previous + '-01' },
      { amount: 11, kind: 'saving', date: previous + '-02' },
      { amount: 90, kind: 'expense', date: getTodayISO() }
    ];
    db.debts = [
      { id: 'a', name: '<Jean>', direction: 'owe', amount: 20, image: '', payments: [{ id: 'p', amount: 5, date: previous + '-01' }] },
      { id: 'b', name: 'Marie', direction: 'owed', amount: 9, image: '', payments: [] }
    ];
    renderDebtSection();
  `, context);
  const get = (id) => context.document.getElementById(id);
  assert.equal(get('debtOwedTotal').textContent, vm.runInContext('formatCurrency(15)', context));
  assert.equal(get('debtReceivableTotal').textContent, vm.runInContext('formatCurrency(9)', context));
  assert.equal(get('monthlySummarySpent').textContent, vm.runInContext('formatCurrency(25)', context));
  assert.equal(get('monthlySummarySaved').textContent, vm.runInContext('formatCurrency(11)', context));
  assert.match(get('debtsList').innerHTML, /&lt;Jean&gt;/);
  assert.match(get('debtsList').innerHTML, /data-payment-id="p"/);
});
