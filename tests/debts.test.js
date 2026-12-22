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

test('settling a debt congratulates the payer or prepares a receipt for the person who paid', () => {
  for (const direction of ['owe', 'owed']) {
    const { context } = appContext();
    context.openDebtPdf = (id) => { context.receiptId = id; };
    context.direction = direction;
    vm.runInContext("db.debts.push({ id: 'd1', name: 'Jean', direction, amount: 10, image: '', payments: [] });", context);
    for (const [id, value] of [['debtPaymentId', 'd1'], ['debtPaymentAmount', '10'], ['debtPaymentDate', '2026-12-01']]) {
      context.document.getElementById(id).value = value;
    }
    vm.runInContext('handleDebtPayment({ preventDefault() {} })', context);
    assert.equal(vm.runInContext('debtRemainingCents(db.debts[0])', context), 0);
    if (direction === 'owe') assert.match(context.lastToast, /Felisitasyon/);
    else assert.equal(context.receiptId, 'd1');
  }
});

test('a PDF receipt contains the payment history and a congratulations message', () => {
  const { context } = appContext();
  const documents = [];
  context.window.jspdf = {
    jsPDF: class {
      constructor() { this.tables = []; documents.push(this); }
      setFont() {}
      setFontSize() {}
      text() {}
      autoTable(table) { this.tables.push(table); this.lastAutoTable = { finalY: 50 }; }
      output(type) { return `output:${type}`; }
    }
  };
  vm.runInContext(fs.readFileSync(require.resolve('../report.js'), 'utf8'), context);
  const output = vm.runInContext(`buildDebtPdf({
    name: 'Marie', direction: 'owed', amount: 100,
    payments: [{ id: 'a', amount: 40, date: '2026-11-02' }, { id: 'b', amount: 60, date: '2026-12-10' }]
  })`, context);
  assert.equal(output, 'output:blob');
  const tables = documents[0].tables;
  assert.equal(tables[1].body[0][0], '02/11/2026');
  assert.equal(tables[1].body[1][0], '10/12/2026');
  assert.match(tables[2].body[0][0], /Felisitasyon Marie/);
  vm.runInContext(`buildDebtPdf({
    name: 'Jean', direction: 'owed', amount: 100,
    payments: [{ id: 'a', amount: 40, date: '2026-11-02' }]
  })`, context);
  assert.equal(documents[1].tables.length, 2);
});

test('a prepared PDF is available to share from a separate user action', async () => {
  const { context } = appContext();
  for (const id of ['debtPdfShare', 'debtPdfRetry']) {
    context.document.getElementById(id).classList = { add() {}, remove() {}, toggle() {} };
  }
  context.File = class { constructor(parts, name, options) { this.name = name; this.type = options.type; } };
  let shared;
  context.navigator.canShare = ({ files }) => files[0].type === 'application/pdf';
  context.navigator.share = async (data) => { shared = data; };
  context.window.jspdf = {
    jsPDF: class {
      static API = { autoTable() {} };
      setFont() {}
      setFontSize() {}
      text() {}
      autoTable() { this.lastAutoTable = { finalY: 50 }; }
      output() { return 'pdf-blob'; }
    }
  };
  vm.runInContext(fs.readFileSync(require.resolve('../report.js'), 'utf8'), context);
  vm.runInContext("openModal = () => {}; db.debts.push({ id: 'd1', name: 'Marie', direction: 'owed', amount: 100, payments: [] });", context);
  await vm.runInContext("openDebtPdf('d1')", context);
  assert.equal(context.document.getElementById('debtPdfDownload').disabled, false);
  assert.equal(context.document.getElementById('debtPdfShare').disabled, false);
  await vm.runInContext('shareDebtPdf()', context);
  assert.equal(shared.files[0].name, 'space-dette-d1.pdf');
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
