'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const test = require('node:test');

function appContext() {
  const elements = new Map();
  const context = vm.createContext({
    console, setTimeout, clearTimeout,
    document: {
      readyState: 'loading',
      addEventListener() {},
      getElementById(id) {
        if (!elements.has(id)) elements.set(id, { value: '', textContent: '', innerHTML: '', classList: { toggle() {} }, dataset: {} });
        return elements.get(id);
      }
    },
    window: { addEventListener() {} },
    navigator: { language: 'ht' },
    localStorage: { getItem: () => null, setItem() {} }
  });
  vm.runInContext(fs.readFileSync(require.resolve('../i18n.js'), 'utf8'), context);
  vm.runInContext(fs.readFileSync(require.resolve('../app.js'), 'utf8'), context);
  vm.runInContext("db = defaultDb(); renderDebtSection = () => {}; renderGoals = () => {}; renderMonthHistory = () => {}; showToast = (message) => { globalThis.lastToast = message; };", context);
  return context;
}

test('a savings-funded expense reduces the displayed savings and balance', () => {
  const context = appContext();
  vm.runInContext(`
    ui.viewMonth = '2026-12';
    db.expenses = [
      { id: 'e1', kind: 'saving', amount: 5000, title: 'Epay', category: 'Épargne', date: '2026-12-22' },
      { id: 'e2', kind: 'expense', amount: 500, title: 'Manje', category: 'Nourriture', date: '2026-12-22', fromSavings: true }
    ];
    renderExpensesList();
  `, context);
  const text = (id) => context.document.getElementById(id).textContent;
  assert.equal(text('expenseSavingsMonthCard'), vm.runInContext('formatCurrency(4500)', context));
  assert.equal(text('expenseSavingsBalanceCard'), vm.runInContext('formatCurrency(4500)', context));
  assert.equal(text('expenseTotalMonthCard'), vm.runInContext('formatCurrency(500)', context));
});

test('monthly net can be negative when spending older savings', () => {
  const context = appContext();
  vm.runInContext(`
    db.expenses = [
      { id: 'e1', kind: 'saving', amount: 5000, date: '2026-11-01' },
      { id: 'e2', kind: 'expense', amount: 500, date: '2026-12-01', fromSavings: true },
      { id: 'e3', kind: 'expense', amount: 100, date: '2026-12-01', fromSavings: false }
    ];
  `, context);
  assert.equal(vm.runInContext("savingsChange(db.expenses.filter(e => e.date.startsWith('2026-12')))", context), -500);
  assert.equal(vm.runInContext('savingsBalance()', context), 4500);
});

test('removing a savings-funded expense restores the available savings', () => {
  const context = appContext();
  vm.runInContext(`
    renderAll = () => {};
    db.expenses = [
      { id: 'e1', kind: 'saving', amount: 5000 },
      { id: 'e2', kind: 'expense', amount: 500, fromSavings: true }
    ];
    deleteExpense('e2');
  `, context);
  assert.equal(vm.runInContext('savingsBalance()', context), 5000);
});

test('a used savings deposit cannot be changed into a budget expense', () => {
  const context = appContext();
  vm.runInContext(`
    db.expenses = [
      { id: 'e1', kind: 'saving', amount: 5000, title: 'Epay', date: '2026-12-01' },
      { id: 'e2', kind: 'expense', amount: 500, date: '2026-12-02', fromSavings: true }
    ];
  `, context);
  for (const [id, value] of [
    ['expenseIdInput', 'e1'], ['expenseAmountInput', '5000'], ['expenseTitleInput', 'Epay'],
    ['expenseKindInput', 'expense'], ['expenseCategoryInput', 'Nourriture'], ['expenseDateInput', '2026-12-01'],
    ['expenseIconInput', 'utensils'], ['expenseIconColorInput', 'none'], ['expenseSourceInput', 'budget']
  ]) context.document.getElementById(id).value = value;
  vm.runInContext('handleExpenseSubmit({ preventDefault() {} })', context);
  assert.equal(vm.runInContext('db.expenses[0].kind', context), 'saving');
  assert.ok(context.lastToast);
});
