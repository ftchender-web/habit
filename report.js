'use strict';

/* =========================================================
   Rapport PDF lisible (noir et blanc), dans la langue choisie.
   jsPDF + AutoTable sont chargés à la demande et mis en cache par le service worker.
   ========================================================= */

const JSPDF_URL = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js';
const AUTOTABLE_URL = 'https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.2/jspdf.plugin.autotable.min.js';

function loadScriptOnce(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = resolve;
    s.onerror = () => reject(new Error('Chargement impossible : ' + src));
    document.head.appendChild(s);
  });
}

async function ensurePdfLibs() {
  if (!window.jspdf) await loadScriptOnce(JSPDF_URL);
  if (!window.jspdf.jsPDF.API.autoTable) await loadScriptOnce(AUTOTABLE_URL);
}

// Les polices PDF standard ne gèrent pas l'espace fine insécable produite par Intl.
const pdfNum = (n) => new Intl.NumberFormat(numberLocale(), { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(n || 0).replace(/[\u202f\u00a0]/g, ' ');
const pdfMoney = (n) => `${pdfNum(n)} ${CURRENCIES[db.currency] || 'G'}`;
const pdfDate = (iso) => iso.split('-').reverse().join('/');
const daysBetween = (a, b) => Math.round((parseISO(b) - parseISO(a)) / 86400000);

let debtPdfId = null;
let debtPdfBlob = null;
let debtPdfFile = null;
let debtPdfVersion = 0;

modalCloseHooks.debtPdfModal = () => {
  debtPdfVersion++;
  debtPdfId = null;
  debtPdfBlob = null;
  debtPdfFile = null;
};

function buildDebtPdf(debt) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const settled = debtRemainingCents(debt) === 0;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(t(settled ? 'debt.receipt' : 'debt.statement'), 15, 20);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(t('pdf.generated', { date: pdfDate(getTodayISO()) }), 15, 28);
  const rows = [
    [t('debt.person'), debt.name],
    [t('debt.direction'), t(debt.direction === 'owe' ? 'debt.iOwe' : 'debt.owedToMe')],
    [t('debt.original'), pdfMoney(debt.amount)],
    [t('debt.paid'), pdfMoney(debtPaidCents(debt) / 100)],
    [t('debt.remaining'), pdfMoney(debtRemainingCents(debt) / 100)]
  ];
  if (db.name) rows.unshift([t('debt.pdfOwner'), db.name]);
  doc.autoTable({ startY: 34, head: [[t('debt.pdfDetails'), '']], body: rows, theme: 'striped', styles: { overflow: 'linebreak' }, margin: { left: 15, right: 15 } });
  const payments = [...debt.payments].sort((a, b) => a.date.localeCompare(b.date));
  doc.autoTable({
    startY: doc.lastAutoTable.finalY + 8,
    head: [[t('debt.history'), t('field.amount')]],
    body: payments.length ? payments.map((payment) => [pdfDate(payment.date), pdfMoney(payment.amount)]) : [[t('debt.noPayments'), '']],
    theme: 'striped',
    margin: { left: 15, right: 15 }
  });
  if (settled && debt.direction === 'owed') {
    doc.autoTable({
      startY: doc.lastAutoTable.finalY + 8,
      body: [[t('debt.congratsRecipient', { name: debt.name })]],
      theme: 'plain',
      styles: { overflow: 'linebreak', fontStyle: 'bold' },
      margin: { left: 15, right: 15 }
    });
  }
  return doc.output('blob');
}

async function openDebtPdf(id) {
  const debt = db.debts.find((item) => item.id === id);
  if (!debt) return;
  const version = ++debtPdfVersion;
  debtPdfId = id;
  debtPdfBlob = null;
  debtPdfFile = null;
  const settled = debtRemainingCents(debt) === 0;
  $('debtPdfTitle').textContent = t(settled ? 'debt.receipt' : 'debt.statement');
  $('debtPdfMessage').textContent = settled && debt.direction === 'owed'
    ? t('debt.congratsRecipient', { name: debt.name })
    : t('debt.pdfDescription', { name: debt.name });
  $('debtPdfStatus').textContent = t('toast.generating');
  $('debtPdfDownload').disabled = true;
  $('debtPdfShare').disabled = true;
  $('debtPdfShare').classList.add('hidden');
  $('debtPdfRetry').classList.add('hidden');
  openModal('debtPdfModal');
  try {
    await ensurePdfLibs();
    if (version !== debtPdfVersion) return;
    debtPdfBlob = buildDebtPdf(debt);
    if (typeof File === 'function') debtPdfFile = new File([debtPdfBlob], `space-dette-${debt.id}.pdf`, { type: 'application/pdf' });
    let canShare = false;
    if (debtPdfFile && navigator.share && navigator.canShare) {
      try { canShare = navigator.canShare({ files: [debtPdfFile] }); }
      catch (error) { console.error('Unable to check PDF sharing support:', error); }
    }
    $('debtPdfDownload').disabled = false;
    $('debtPdfShare').disabled = !canShare;
    $('debtPdfShare').classList.toggle('hidden', !canShare);
    $('debtPdfStatus').textContent = t(canShare ? 'debt.pdfReady' : 'debt.pdfDownloadHint');
  } catch (error) {
    if (version !== debtPdfVersion) return;
    console.error('Unable to generate debt PDF:', error);
    $('debtPdfStatus').textContent = t('toast.pdfFail');
    $('debtPdfRetry').classList.remove('hidden');
  }
}

async function shareDebtPdf() {
  if (!debtPdfFile || !navigator.share) return;
  try {
    await navigator.share({ title: t('debt.pdfTitle'), files: [debtPdfFile] });
  } catch (error) {
    if (error.name === 'AbortError') return;
    console.error('Unable to share debt PDF:', error);
    showToast(t('debt.shareFailed'));
  }
}

function downloadDebtPdf() {
  if (!debtPdfBlob || !debtPdfId) return;
  const url = URL.createObjectURL(debtPdfBlob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `space-dette-${debtPdfId}.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  showToast(t('toast.pdfOk'));
}

function reportRange(kind) {
  const today = getTodayISO();
  if (kind === 'month') return { from: today.substring(0, 8) + '01', label: t('range.month') };
  if (kind === '90') return { from: addDays(today, -89), label: t('range.90') };
  if (kind === 'all') {
    const all = [
      ...db.habits.flatMap((h) => [h.createdAt, ...h.completedDates]),
      ...db.expenses.map((e) => e.date), ...db.plans.map((p) => p.date),
      ...db.notes.map((n) => toISO(new Date(n.created)))
    ].sort();
    return { from: all[0] || addDays(today, -29), label: t('range.all') };
  }
  return { from: addDays(today, -29), label: t('range.30') };
}

async function generateReport(kind) {
  const btn = $('pdfBtn');
  const original = btn.innerHTML;
  btn.disabled = true;
  btn.textContent = t('toast.generating');
  try {
    await ensurePdfLibs();
    buildReport(kind);
    showToast(t('toast.pdfOk'));
  } catch (err) {
    console.error(err);
    showToast(t('toast.pdfFail'));
  } finally {
    btn.disabled = false;
    btn.innerHTML = original;
    safeCreateIcons();
  }
}

function buildReport(kind) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const W = 210, H = 297, M = 16;
  const TEXT = [20, 23, 26], GRAY = [110, 116, 122], LINE = [226, 228, 231], SOFT = [244, 245, 246];
  const today = getTodayISO();
  const { from, label } = reportRange(kind);
  const planTo = addDays(today, 14);
  let y = 0;

  const ensureSpace = (h) => { if (y + h > H - 20) { doc.addPage(); y = 20; } };
  const heading = (txt) => {
    ensureSpace(26);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(12); doc.setTextColor(...TEXT);
    doc.text(txt, M, y);
    doc.setDrawColor(...LINE); doc.setLineWidth(0.3); doc.line(M, y + 2.5, W - M, y + 2.5);
    y += 7;
  };
  const table = (opts) => {
    doc.autoTable({
      startY: y, margin: { left: M, right: M, bottom: 20 }, theme: 'plain',
      styles: { font: 'helvetica', fontSize: 9, textColor: TEXT, cellPadding: { top: 2.4, bottom: 2.4, left: 2, right: 2 }, lineColor: LINE, lineWidth: { bottom: 0.2 }, overflow: 'linebreak' },
      headStyles: { textColor: GRAY, fontStyle: 'bold', fontSize: 8, lineColor: [200, 203, 207], lineWidth: { bottom: 0.4 } },
      ...opts,
      didParseCell: (d) => {
        const cs = opts.columnStyles && opts.columnStyles[d.column.index];
        if (d.section === 'head' && cs && cs.halign) d.cell.styles.halign = cs.halign;
        if (opts.didParseCell) opts.didParseCell(d);
      }
    });
    y = doc.lastAutoTable.finalY + 8;
  };
  const note = (txt) => {
    doc.setFont('helvetica', 'italic'); doc.setFontSize(9); doc.setTextColor(...GRAY);
    doc.text(txt, M, y); y += 8;
  };

  /* ----- En-tête ----- */
  doc.setFont('helvetica', 'bold'); doc.setFontSize(22); doc.setTextColor(...TEXT);
  doc.text('Space', M, 24);
  doc.setFillColor(...TEXT); doc.rect(M, 28, 16, 1.2, 'F');
  doc.setFont('helvetica', 'normal'); doc.setFontSize(10); doc.setTextColor(...GRAY);
  doc.text(t('pdf.range', { label, from: pdfDate(from), to: pdfDate(today) }), M, 36);
  doc.text(t('pdf.generated', { date: pdfDate(today) }), M, 41.5);
  y = 52;

  /* ----- Chiffres clés ----- */
  const habits = db.habits.filter((h) => !isTask(h));
  const tasks = db.habits.filter(isTask);
  const inRange = (iso) => iso >= from && iso <= today;
  let possible = 0, doneCount = 0;
  const activeDaySet = new Set();
  habits.forEach((h) => {
    const first = [h.createdAt, ...h.completedDates].sort()[0];
    const start = first > from ? first : from;
    if (start <= today) possible += daysBetween(start, today) + 1;
    h.completedDates.forEach((d) => { if (inRange(d)) { doneCount++; activeDaySet.add(d); } });
  });
  const rate = possible ? Math.min(100, Math.round((doneCount / possible) * 100)) : 0;
  const spent = sum(budgetExpenses().filter((e) => inRange(e.date)));
  const saved = savingsChange(db.expenses.filter((e) => inRange(e.date)));

  const kpis = [[t('pdf.kpi.rate'), `${rate}%`], [t('pdf.kpi.active'), String(activeDaySet.size)], [t('pdf.kpi.spent'), pdfMoney(spent)], [t('pdf.kpi.saved'), pdfMoney(saved)]];
  const bw = (W - 2 * M - 3 * 4) / 4;
  kpis.forEach(([lbl, val], i) => {
    const x = M + i * (bw + 4);
    doc.setFillColor(...SOFT); doc.setDrawColor(...LINE); doc.setLineWidth(0.2);
    doc.roundedRect(x, y, bw, 20, 2, 2, 'FD');
    doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(...GRAY);
    doc.text(lbl, x + 4, y + 7, { maxWidth: bw - 6 });
    doc.setFont('helvetica', 'bold'); doc.setFontSize(val.length > 11 ? 10 : 13); doc.setTextColor(...TEXT);
    doc.text(val, x + 4, y + 15);
  });
  y += 32;

  /* ----- Habitudes ----- */
  heading(t('pdf.habits'));
  if (habits.length) {
    table({
      head: [[t('pdf.col.habit'), t('pdf.col.category'), t('pdf.col.streak'), t('pdf.col.best'), t('pdf.col.days')]],
      body: habits.map((h) => [h.title, catLabel(h.category), `${computeStreak(h.completedDates)} ${t('unit.day')}`, `${bestStreakOf(new Set(h.completedDates))} ${t('unit.day')}`, String(h.completedDates.filter(inRange).length)]),
      columnStyles: { 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' } }
    });
  } else note(t('pdf.noHabits'));

  if (tasks.length) {
    ensureSpace(30);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10); doc.setTextColor(...TEXT);
    doc.text(t('pdf.tasks'), M, y); y += 3;
    table({
      head: [[t('pdf.col.task'), t('pdf.col.category'), t('pdf.col.status')]],
      body: tasks.map((k) => [k.title, catLabel(k.category), k.completedDates.length ? t('pdf.doneOn', { date: pdfDate(k.completedDates[k.completedDates.length - 1]) }) : t('pdf.todo')])
    });
  }

  /* ----- Calendrier ----- */
  heading(t('pdf.planning'));
  const planDates = [...new Set(db.plans.filter((p) => p.date >= from && p.date <= planTo).map((p) => p.date))].sort();
  if (planDates.length) {
    const body = [];
    planDates.forEach((d) => {
      body.push([{ content: fmtDayLong(d), colSpan: 3, styles: { fontStyle: 'bold', fillColor: SOFT, textColor: TEXT } }]);
      plansOf(d).forEach((p) => body.push([p.allDay ? t('pdf.allDay') : planMeta(p), p.title, p.done ? t('pdf.doneS') : t('pdf.todo')]));
    });
    table({
      head: [[t('pdf.col.time'), t('pdf.col.task'), t('pdf.col.status')]],
      body,
      columnStyles: { 0: { cellWidth: 30 }, 2: { cellWidth: 24, halign: 'right' } }
    });
  } else note(t('pdf.noPlan'));

  /* ----- Notes ----- */
  heading(t('pdf.notes'));
  const notes = db.notes.filter((n) => inRange(toISO(new Date(n.updated)))).sort((a, b) => b.updated - a.updated);
  if (notes.length) {
    const body = [];
    notes.forEach((n) => {
      body.push([{ content: noteTitleOf(n), styles: { fontStyle: 'bold', fillColor: SOFT } }, { content: pdfDate(toISO(new Date(n.updated))), styles: { halign: 'right', fillColor: SOFT, textColor: GRAY } }]);
      const text = (n.title.trim() ? n.body : n.body.split('\n').slice(1).join('\n')).trim();
      if (text) body.push([{ content: text.length > 900 ? text.slice(0, 900) + '…' : text, colSpan: 2, styles: { textColor: GRAY } }]);
    });
    table({ body, columnStyles: { 1: { cellWidth: 28 } } });
  } else note(t('pdf.noNotes'));

  /* ----- Dépenses & épargne ----- */
  heading(t('pdf.expenses'));
  const ops = db.expenses.filter((e) => inRange(e.date)).sort((a, b) => (a.date < b.date ? 1 : -1));
  if (ops.length) {
    const totals = {};
    ops.filter((e) => !isSaving(e) && !e.fromSavings).forEach((e) => { totals[e.category] = (totals[e.category] || 0) + e.amount; });
    const cats = Object.entries(totals).sort((a, b) => b[1] - a[1]);
    const viaSavings = sum(ops.filter(paidFromSavings));
    const bold = (c) => ({ content: c, styles: { fontStyle: 'bold' } });
    const rows = [
      ...cats.map(([c, v]) => [catLabel(c), pdfMoney(v), `${Math.round((v / spent) * 100)}%`]),
      [bold(t('pdf.totalSpent')), bold(pdfMoney(spent)), ''],
      [t('pdf.totalSavingsPaid'), pdfMoney(viaSavings), ''],
      [bold(t('pdf.savingsBalance')), bold(pdfMoney(savingsBalance())), '']
    ];
    table({
      head: [[t('pdf.col.category'), t('pdf.col.total'), t('pdf.col.share')]],
      body: rows,
      columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right', cellWidth: 20 } }
    });
    table({
      head: [[t('pdf.col.date'), t('pdf.col.desc'), t('pdf.col.category'), t('pdf.col.amount')]],
      body: ops.map((e) => [pdfDate(e.date), e.fromSavings ? `${e.title} ${t('pdf.viaSavings')}` : e.title, catLabel(e.category), `${isSaving(e) ? '+' : '-'}${pdfMoney(e.amount)}`]),
      columnStyles: { 0: { cellWidth: 24 }, 3: { halign: 'right', cellWidth: 34 } },
      didParseCell: (d) => {
        if (d.section === 'body' && d.column.index === 3 && String(d.cell.raw).startsWith('+')) d.cell.styles.fontStyle = 'bold';
      }
    });
  } else note(t('pdf.noOps'));

  /* ----- Pied de page ----- */
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    doc.setDrawColor(...LINE); doc.setLineWidth(0.2); doc.line(M, H - 14, W - M, H - 14);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(...GRAY);
    doc.text('Space', M, H - 9);
    doc.text(t('pdf.page', { i, n: pages }), W - M, H - 9, { align: 'right' });
  }

  doc.save(`space_rapport_${today}.pdf`);
}
