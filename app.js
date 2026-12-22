'use strict';

/* =========================================================
   Space — habitudes, calendrier, notes & dépenses
   ========================================================= */

const STORAGE_KEY = 'mon_espace_db_v1';
const PROFILE_NAME_KEY = 'space_profile_name_v1';
const PWA_GUIDE_KEY = 'space_pwa_install_guide_seen_v1';
const PUSH_INSTALLATION_KEY = 'space_push_installation_v1';
const PUSH_PROMPT_SEEN_KEY = 'space_push_prompt_seen_v1';
const CURRENCIES = { HTG: 'G', USD: '$', EUR: '€' };
const HABIT_CATS = ['Santé', 'Productivité', 'Apprentissage', 'Personnel'];
const EXPENSE_CATS = ['Nourriture', 'Transport', 'Factures', 'Loisirs', 'Autre'];
// Couleurs de repère (jamais de vert) : définies dans styles.css (--k1 … --k7)
const COLOR_KEYS = ['k1', 'k2', 'k3', 'k4', 'k5', 'k6', 'k7'];
const ICON_COLOR_KEYS = ['none', ...COLOR_KEYS];
const CAT_COLORS = { Nourriture: 'var(--k4)', Transport: 'var(--k1)', Factures: 'var(--k5)', Loisirs: 'var(--k3)', 'Épargne': 'var(--k2)', Autre: 'var(--k7)' };
const HABIT_COLOR = { 'Santé': 'k6', 'Productivité': 'k1', Apprentissage: 'k5', Personnel: 'k2' };
const MOODS = [
  { v: 1, icon: 'frown', k: 'k6' }, { v: 2, icon: 'annoyed', k: 'k4' }, { v: 3, icon: 'meh', k: 'k5' },
  { v: 4, icon: 'smile', k: 'k1' }, { v: 5, icon: 'laugh', k: 'k2' }
];
const MOOD_ICON_SET = new Set(MOODS.map((m) => m.icon));
const colorVar = (k) => `var(--${COLOR_KEYS.includes(k) ? k : 'k1'})`;
const moodOf = (v) => MOODS.find((m) => m.v === v);
const CAT_ICON = {
  Nourriture: 'utensils', Transport: 'bus', Factures: 'receipt', Loisirs: 'gamepad-2', 'Épargne': 'piggy-bank', Autre: 'shopping-bag',
  'Santé': 'heart-pulse', 'Productivité': 'briefcase', Apprentissage: 'book-open', Personnel: 'sparkles'
};
const ICONS = [
  'droplet', 'dumbbell', 'book-open', 'brain', 'moon', 'apple', 'coffee', 'pill',
  'heart-pulse', 'footprints', 'bike', 'music', 'code', 'briefcase', 'graduation-cap', 'sparkles',
  'leaf', 'sun', 'smile', 'target', 'phone', 'house', 'utensils', 'bus',
  'receipt', 'gamepad-2', 'piggy-bank', 'shopping-bag', 'car', 'gift', 'star', 'clock',
  'file-text', 'bell', 'heart', 'shopping-cart', 'wifi', 'shirt', 'plane', 'pizza'
];
const ICON_SET = new Set(ICONS);
const ICON_COLOR_LABELS = { k1: 'blue', k2: 'purple', k3: 'pink', k4: 'orange', k5: 'yellow', k6: 'red', k7: 'gray' };
const DEFAULT_PLAN_ICON = 'clock';
const DEFAULT_NOTE_ICON = 'file-text';
const ALERTS_TIMED = [-1, 0, 5, 10, 15, 30, 60, 120, 1440];
const ALERTS_ALLDAY = [-1, 0, 1440, 2880];
const ALL_DAY_HOUR = '09:00';

/* ---------- Dates (toujours en heure LOCALE, jamais UTC) ---------- */
const pad = (n) => String(n).padStart(2, '0');
const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const getTodayISO = () => toISO(new Date());
const parseISO = (iso) => new Date(iso + 'T00:00:00');
const addDays = (iso, n) => { const d = parseISO(iso); d.setDate(d.getDate() + n); return toISO(d); };
const daysAgoISO = (n) => addDays(getTodayISO(), -n);
const mondayOf = (iso) => addDays(iso, -((parseISO(iso).getDay() + 6) % 7));
const monthKey = (d) => toISO(d).substring(0, 7);
const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const validISO = (s) => typeof s === 'string' && ISO_RE.test(s) && toISO(parseISO(s)) === s;
const fmtDayLong = (iso) => formatLongDate(parseISO(iso));
const fmtDayShort = (iso) => formatShortDate(parseISO(iso));

function shiftMonth(key, delta) {
  const [y, m] = key.split('-').map(Number);
  return monthKey(new Date(y, m - 1 + delta, 1));
}
function monthLabelOf(key, short) {
  const [y, m] = key.split('-').map(Number);
  return short ? monthName(m - 1, true) : formatMonthYear(y, m - 1);
}
function computeStreak(dates) {
  const set = new Set(dates || []);
  let iso = getTodayISO();
  if (!set.has(iso)) iso = addDays(iso, -1);
  let streak = 0;
  while (set.has(iso)) { streak++; iso = addDays(iso, -1); }
  return streak;
}
function bestStreakOf(dateSet) {
  const arr = [...dateSet].sort();
  let best = 0, run = 0, prev = null;
  for (const iso of arr) {
    run = prev && addDays(prev, 1) === iso ? run + 1 : 1;
    best = Math.max(best, run);
    prev = iso;
  }
  return best;
}

/* ---------- Utilitaires ---------- */
const $ = (id) => document.getElementById(id);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const isSaving = (e) => e.kind === 'saving';
const sum = (list) => list.reduce((a, c) => a + c.amount, 0);
const escapeHTML = (str) => String(str).replace(/[&<>'"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[c]));
const safeCreateIcons = () => { if (window.lucide && typeof window.lucide.createIcons === 'function') window.lucide.createIcons(); };
const cap = capFirst;

function formatCurrency(num) {
  const n = new Intl.NumberFormat(numberLocale(), { minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(num || 0);
  return `${n} ${CURRENCIES[db.currency] || 'G'}`;
}

/* ---------- Données ---------- */
let db = defaultDb();
const ui = {
  tab: 'bilan', habitFilter: 'all', expenseFilter: 'all', viewMonth: null, heatmapHabit: 'all',
  heatmapSel: null, planDate: null, calMonth: null, today: null, pop: null, noteId: null, noteQuery: '',
  moodPick: null, moodEntryId: null, moodPhoto: '', moodSavedNoteId: null, photoTarget: 'mood'
};

function defaultDb() {
  return { name: '', habits: [], expenses: [], debts: [], plans: [], notes: [], moods: [], monthlyBudget: 0, currency: 'HTG', savingsGoal: 0, dailyLimit: 0 };
}

/* Nettoie n'importe quelle donnée (stockage local ou fichier importé) :
   types forcés, ids limités à [A-Za-z0-9_-], dates/montants valides, icônes connues. */
function sanitizeDb(raw, preservePushState = true) {
  raw = raw && typeof raw === 'object' ? raw : {};
  const out = defaultDb();
  const str = (v, max) => String(v ?? '').trim().slice(0, max);
  out.name = str(raw.name, 40);
  const cleanId = (v, used) => {
    let id = String(v ?? '').replace(/[^\w-]/g, '').slice(0, 40);
    if (!id || used.has(id)) id = uid();
    used.add(id);
    return id;
  };
  const icon = (v, fallback) => (ICON_SET.has(v) ? v : fallback);
  const iconColor = (v) => ICON_COLOR_KEYS.includes(v) ? v : 'none';
  const ts = (v) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? n : Date.now(); };

  let used = new Set();
  for (const h of Array.isArray(raw.habits) ? raw.habits : []) {
    if (!h || typeof h !== 'object') continue;
    const title = str(h.title, 120);
    if (!title) continue;
    const category = HABIT_CATS.includes(h.category) ? h.category : 'Personnel';
    out.habits.push({
      id: cleanId(h.id, used), title, type: h.type === 'task' ? 'task' : 'habit', category,
      icon: icon(h.icon, CAT_ICON[category]),
      iconColor: iconColor(h.iconColor),
      completedDates: [...new Set((Array.isArray(h.completedDates) ? h.completedDates : []).filter(validISO))].sort(),
      createdAt: validISO(h.createdAt) ? h.createdAt : getTodayISO()
    });
  }

  used = new Set();
  for (const e of Array.isArray(raw.expenses) ? raw.expenses : []) {
    if (!e || typeof e !== 'object') continue;
    const amount = Math.round(Number(e.amount) * 100) / 100;
    const title = str(e.title, 120);
    if (!title || !Number.isFinite(amount) || amount <= 0 || !validISO(e.date)) continue;
    const kind = e.kind === 'saving' ? 'saving' : 'expense';
    const category = kind === 'saving' ? 'Épargne' : (EXPENSE_CATS.includes(e.category) ? e.category : 'Autre');
    out.expenses.push({ id: cleanId(e.id, used), kind, title, amount, category, icon: icon(e.icon, CAT_ICON[category]), iconColor: iconColor(e.iconColor), date: e.date, fromSavings: kind === 'expense' && e.fromSavings === true });
  }

  used = new Set();
  for (const d of Array.isArray(raw.debts) ? raw.debts : []) {
    if (!d || typeof d !== 'object') continue;
    const name = str(d.name, 120);
    const amount = Math.round(Number(d.amount) * 100);
    if (!name || !Number.isSafeInteger(amount) || amount <= 0 || !['owe', 'owed'].includes(d.direction)) continue;
    const payments = [];
    let paid = 0;
    const paymentIds = new Set();
    for (const p of Array.isArray(d.payments) ? d.payments : []) {
      if (!p || typeof p !== 'object') continue;
      const cents = Math.round(Number(p.amount) * 100);
      if (!Number.isSafeInteger(cents) || cents <= 0 || paid + cents > amount || !validISO(p.date)) continue;
      payments.push({ id: cleanId(p.id, paymentIds), amount: cents / 100, date: p.date });
      paid += cents;
    }
    const image = typeof d.image === 'string' && d.image.length <= 400000 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(d.image) ? d.image : '';
    out.debts.push({ id: cleanId(d.id, used), name, direction: d.direction, amount: amount / 100, image, payments });
  }

  used = new Set();
  for (const p of Array.isArray(raw.plans) ? raw.plans : []) {
    if (!p || typeof p !== 'object') continue;
    const title = str(p.title, 120);
    if (!title || !validISO(p.date)) continue;
    const time = TIME_RE.test(p.time) ? p.time : '';
    const allDay = p.allDay === true || !time;
    const endTime = !allDay && TIME_RE.test(p.endTime) && p.endTime > time ? p.endTime : '';
    const valid = allDay ? ALERTS_ALLDAY : ALERTS_TIMED;
    const alert = valid.includes(Number(p.alert)) ? Number(p.alert) : -1;
    out.plans.push({
      id: cleanId(p.id, used), date: p.date, title, icon: icon(p.icon, DEFAULT_PLAN_ICON), iconColor: iconColor(p.iconColor), color: COLOR_KEYS.includes(p.color) ? p.color : 'k1',
      allDay, time: allDay ? '' : time, endTime, alert, done: p.done === true, notified: p.notified === true,
      pushScheduled: preservePushState && p.pushScheduled === true
    });
  }

  used = new Set();
  if (Array.isArray(raw.notes)) {
    for (const n of raw.notes) {
      if (!n || typeof n !== 'object') continue;
      const title = str(n.title, 120);
      const body = String(n.body ?? '').slice(0, 20000);
      if (!title && !body.trim()) continue;
      const image = typeof n.image === 'string' && n.image.length <= 400000 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(n.image) ? n.image : '';
      const mood = MOODS.some((m) => m.v === Number(n.mood)) ? Number(n.mood) : 0;
      const defaultIconColor = mood ? moodOf(mood).k : 'none';
      out.notes.push({ id: cleanId(n.id, used), title, body, icon: ICON_SET.has(n.icon) || MOOD_ICON_SET.has(n.icon) ? n.icon : DEFAULT_NOTE_ICON, iconColor: iconColor(n.iconColor || defaultIconColor), pinned: n.pinned === true, mood, image, created: ts(n.created), updated: ts(n.updated) });
    }
  } else if (raw.notes && typeof raw.notes === 'object') {
    // Ancien format : une note par jour { 'AAAA-MM-JJ': 'texte' }
    for (const [k, v] of Object.entries(raw.notes)) {
      if (validISO(k) && typeof v === 'string' && v.trim()) {
        const time = parseISO(k).getTime();
        out.notes.push({ id: cleanId('n_' + k, used), title: '', body: v.slice(0, 20000), icon: DEFAULT_NOTE_ICON, iconColor: 'none', pinned: false, mood: 0, image: '', created: time, updated: time });
      }
    }
  }

  used = new Set();
  const noteIds = new Set(out.notes.map((n) => n.id));
  for (const m of Array.isArray(raw.moods) ? raw.moods : []) {
    if (!m || typeof m !== 'object' || !MOODS.some((x) => x.v === Number(m.mood))) continue;
    const noteId = String(m.noteId ?? '').replace(/[^\w-]/g, '');
    out.moods.push({ id: cleanId(m.id, used), ts: ts(m.ts), mood: Number(m.mood), noteId: noteIds.has(noteId) ? noteId : '' });
  }
  out.moods = out.moods.slice(-2000);

  const budget = Number(raw.monthlyBudget);
  out.monthlyBudget = Number.isFinite(budget) && budget >= 0 ? budget : 0;
  out.currency = CURRENCIES[raw.currency] ? raw.currency : 'HTG';
  out.savingsGoal = Math.max(0, Number(raw.savingsGoal) || 0);
  out.dailyLimit = Math.max(0, Number(raw.dailyLimit) || 0);
  return out;
}

function loadDb() {
  let stored = null;
  const savedName = readProfileName();
  try { stored = localStorage.getItem(STORAGE_KEY); } catch (e) { /* stockage indisponible */ }
  if (stored) {
    try {
      db = sanitizeDb(JSON.parse(stored));
      if (savedName) db.name = savedName;
      else if (db.name) writeProfileName(db.name);
      return;
    } catch (e) { console.error(e); }
  }
  db = defaultDb();
  db.name = savedName;
  saveDb();
}

function readProfileName() {
  try { return String(localStorage.getItem(PROFILE_NAME_KEY) || '').trim().slice(0, 40); }
  catch (e) { console.error(e); return ''; }
}

function writeProfileName(name) {
  try { localStorage.setItem(PROFILE_NAME_KEY, name); }
  catch (e) { console.error(e); }
}

function saveDb() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    if (db.name) writeProfileName(db.name);
    return true;
  }
  catch (e) { showToast(t('toast.storage')); return false; }
}

/* ---------- Épargne : dépôts moins retraits (dépenses payées avec l'épargne) ---------- */
const paidFromSavings = (e) => !isSaving(e) && e.fromSavings === true;
const budgetExpenses = () => db.expenses.filter((e) => !isSaving(e));
function savingsChange(entries) {
  const deposits = sum(entries.filter(isSaving));
  const withdrawals = sum(entries.filter(paidFromSavings));
  return Math.round((deposits - withdrawals) * 100) / 100;
}
function savingsBalance(excludeId) {
  return savingsChange(db.expenses.filter((e) => e.id !== excludeId));
}

/* ---------- Thème : le nouveau thème « jaillit » du bouton et remplit l'écran ---------- */
function applyTheme(isDark) {
  document.documentElement.classList.toggle('dark', isDark);
  try { localStorage.setItem('theme', isDark ? 'dark' : 'light'); } catch (e) { /* ignore */ }
  $('theme-meta').setAttribute('content', isDark ? '#0C0D0F' : '#F4F5F6');
}

function followSystemTheme(event) {
  try { if (localStorage.getItem('theme')) return; } catch (e) { /* follow the device when storage is unavailable */ }
  const isDark = event ? event.matches : window.matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.classList.toggle('dark', isDark);
  $('theme-meta').setAttribute('content', isDark ? '#0C0D0F' : '#F4F5F6');
}

function toggleTheme(originEl) {
  const root = document.documentElement;
  if (root.classList.contains('theme-switching')) return;
  const toDark = !root.classList.contains('dark');
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { applyTheme(toDark); return; }

  const rect = originEl ? originEl.getBoundingClientRect() : { left: window.innerWidth / 2, top: 0, width: 0, height: 0 };
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  const frames = { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] };
  const timing = { duration: 800, easing: 'cubic-bezier(0.65, 0, 0.25, 1)' };

  root.classList.add('theme-switching');
  const done = () => root.classList.remove('theme-switching');

  if (document.startViewTransition) {
    const vt = document.startViewTransition(() => applyTheme(toDark));
    vt.ready.then(() => root.animate(frames, { ...timing, pseudoElement: '::view-transition-new(root)' })).catch(() => {});
    vt.finished.then(done, done);
    return;
  }

  const overlay = document.createElement('div');
  overlay.style.cssText = `position:fixed;inset:0;z-index:300;pointer-events:none;background:${toDark ? '#0c0d0f' : '#f4f5f6'};clip-path:circle(0px at ${x}px ${y}px)`;
  document.body.appendChild(overlay);
  overlay.animate(frames, { ...timing, fill: 'forwards' }).finished.then(() => {
    applyTheme(toDark);
    requestAnimationFrame(() => { overlay.remove(); done(); });
  });
}

/* ---------- Toast (avec action « Annuler ») ---------- */
let toastTimer = null;
function showToast(msg, action) {
  const toast = $('toast');
  $('toastMessage').textContent = msg;
  const btn = $('toastAction');
  if (action) {
    btn.textContent = action.label;
    btn.classList.remove('hidden');
    btn.onclick = () => { action.fn(); hideToast(); };
  } else {
    btn.classList.add('hidden');
    btn.onclick = null;
  }
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(hideToast, action ? 5500 : 2600);
}
function hideToast() { $('toast').classList.remove('show'); }

/* ---------- Modals : animées, page bloquée derrière, fermeture Échap / clic dehors ---------- */
let lockedScrollY = 0;
const modalCloseHooks = {};
function lockScroll() {
  if (document.body.classList.contains('modal-open')) return;
  lockedScrollY = window.scrollY;
  document.body.style.top = `-${lockedScrollY}px`;
  document.body.classList.add('modal-open');
}
function unlockScroll() {
  if (document.querySelector('.modal.open')) return;
  document.body.classList.remove('modal-open');
  document.body.style.top = '';
  window.scrollTo(0, lockedScrollY);
}
function openModal(id) {
  const el = $(id);
  if (!el) return;
  lockScroll();
  safeCreateIcons();
  el.querySelector('.sheet')?.style.removeProperty('transform');
  el.querySelector('.sheet')?.classList.remove('dragging');
  el.style.removeProperty('--sheet-drag-progress');
  el.classList.add('open');
  el.setAttribute('aria-hidden', 'false');
  if (window.matchMedia('(pointer: fine)').matches) {
    const f = el.querySelector('input.input:not([type=hidden]):not([type=date]):not([type=time]):not([type=file]), input.note-title');
    if (f) setTimeout(() => f.focus({ preventScroll: true }), 280);
  }
}
function closeModal(id) {
  const el = $(id);
  if (!el || !el.classList.contains('open')) return;
  el.classList.remove('open');
  el.setAttribute('aria-hidden', 'true');
  if (document.activeElement && el.contains(document.activeElement)) document.activeElement.blur();
  if (modalCloseHooks[id]) modalCloseHooks[id]();
  unlockScroll();
  if (pwaGuidePending) maybeShowPwaGuide();
  if (pushPromptPending) maybeShowPushPrompt();
}

let confirmResolver = null;
function confirmInApp(message, destructive) {
  return new Promise((resolve) => {
    if (confirmResolver) settleConfirmation(false);
    confirmResolver = resolve;
    $('confirmMessage').textContent = message;
    $('confirmAccept').classList.toggle('danger', Boolean(destructive));
    $('confirmAccept').classList.toggle('primary', !destructive);
    openModal('confirmModal');
    $('confirmCancel').focus({ preventScroll: true });
  });
}

function settleConfirmation(confirmed) {
  const resolve = confirmResolver;
  confirmResolver = null;
  if ($('confirmModal').classList.contains('open')) closeModal('confirmModal');
  if (resolve) resolve(confirmed);
}

modalCloseHooks.confirmModal = () => {
  const resolve = confirmResolver;
  confirmResolver = null;
  if (resolve) resolve(false);
};

let pointerStartedOnBackdrop = false;
document.addEventListener('pointerdown', (e) => { pointerStartedOnBackdrop = e.target.classList && e.target.classList.contains('modal'); });
document.addEventListener('click', (e) => {
  if (pointerStartedOnBackdrop && e.target.classList && e.target.classList.contains('modal')) closeModal(e.target.id);
  pointerStartedOnBackdrop = false;
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  const open = document.querySelectorAll('.modal.open');
  if (open.length) closeModal(open[open.length - 1].id);
});

let modalDrag = null;
document.addEventListener('pointerdown', (e) => {
  const handle = e.target.closest('.sheet-head');
  const modal = handle?.closest('.modal.open');
  const sheet = handle?.closest('.sheet');
  if (!window.matchMedia('(max-width: 639px)').matches || !modal || !sheet || (e.pointerType === 'mouse' && e.button !== 0)) return;
  modalDrag = { pointerId: e.pointerId, startY: e.clientY, lastY: e.clientY, lastAt: performance.now(), velocity: 0, modal, sheet };
  sheet.classList.add('dragging');
});
document.addEventListener('pointermove', (e) => {
  if (!modalDrag || e.pointerId !== modalDrag.pointerId) return;
  const now = performance.now();
  const delta = e.clientY - modalDrag.startY;
  const translateY = delta > 0 ? delta : Math.max(-28, delta * 0.25);
  const elapsed = Math.max(1, now - modalDrag.lastAt);
  modalDrag.velocity = (e.clientY - modalDrag.lastY) / elapsed;
  modalDrag.lastY = e.clientY;
  modalDrag.lastAt = now;
  modalDrag.sheet.style.transform = `translateY(${translateY}px)`;
  modalDrag.modal.style.setProperty('--sheet-drag-progress', String(Math.min(0.7, Math.max(0, delta / 420))));
});
function finishModalDrag(e) {
  if (!modalDrag || (e && e.pointerId !== modalDrag.pointerId)) return;
  const { startY, lastY, velocity, modal, sheet } = modalDrag;
  const delta = lastY - startY;
  const shouldClose = delta > 110 || (delta > 60 && velocity > 0.8);
  modalDrag = null;
  sheet.classList.remove('dragging');
  modal.style.removeProperty('--sheet-drag-progress');
  if (shouldClose) closeModal(modal.id);
  else sheet.style.transform = '';
}
document.addEventListener('pointerup', finishModalDrag);
document.addEventListener('pointercancel', finishModalDrag);

/* ---------- Onglets ---------- */
const TABS = ['bilan', 'habits', 'plan', 'expenses', 'notes'];

// Le disque translucide se place sur l'onglet actif, d'une pastille à l'autre.
function positionTabIndicator(instant) {
  const active = document.querySelector('.tab.is-active');
  const ind = $('tabIndicator');
  const box = $('tabbar');
  if (!active || !ind || !box) return;
  const a = active.getBoundingClientRect();
  const b = box.getBoundingClientRect();
  if (instant) ind.style.transition = 'none';
  ind.style.width = `${a.width}px`;
  ind.style.height = `${a.height}px`;
  ind.style.transform = `translate(${a.left - b.left}px, ${a.top - b.top}px)`;
  if (instant) { void ind.offsetWidth; ind.style.transition = ''; }
}

function switchTab(name) {
  if (!TABS.includes(name)) return;
  if (ui.noteId && name !== 'notes') closeNoteEditor();
  const changed = ui.tab !== name;
  ui.tab = name;
  document.querySelectorAll('.panel').forEach((p) => {
    const on = p.id === `tab-${name}`;
    if (on && !p.classList.contains('active')) {
      p.classList.add('active', 'entering');
      setTimeout(() => p.classList.remove('entering'), 900);
    } else if (!on) {
      p.classList.remove('active', 'entering');
    }
  });
  document.querySelectorAll('.tab').forEach((b) => b.classList.toggle('is-active', b.dataset.id === name));
  positionTabIndicator();
  if (changed) renderAll();
  window.scrollTo({ top: 0, behavior: changed ? 'smooth' : 'auto' });
}

/* ---------- Sélecteur d'icônes ---------- */
function buildIconPickers() {
  const html = ICONS.map((n) => `<button type="button" data-act="pick-icon" data-id="${n}" aria-label="${n}"><i data-lucide="${n}"></i></button>`).join('');
  document.querySelectorAll('.icon-picker').forEach((p) => { p.innerHTML = html; });
}

function buildIconColorSwatches() {
  document.querySelectorAll('.icon-color-swatches').forEach((box) => {
    const inputId = box.dataset.iconColorInput;
    box.innerHTML = ICON_COLOR_KEYS.map((k) => {
      const label = t('iconColor.' + (k === 'none' ? 'none' : ICON_COLOR_LABELS[k]));
      return `<button type="button" class="icon-swatch ${k === 'none' ? 'none' : ''}" data-act="icon-color" data-id="${k}" aria-label="${escapeHTML(label)}" title="${escapeHTML(label)}" ${k === 'none' ? '' : `style="--k:var(--${k})"`}>${k === 'none' ? '<i data-lucide="ban"></i>' : ''}</button>`;
    }).join('');
    setIconColor(inputId, $(inputId).value || 'none');
  });
  safeCreateIcons();
}

function setIconColor(inputId, value) {
  const key = ICON_COLOR_KEYS.includes(value) ? value : 'none';
  $(inputId).value = key;
  document.querySelectorAll('.icon-color-swatches').forEach((box) => {
    if (box.dataset.iconColorInput === inputId) {
      box.querySelectorAll('.icon-swatch').forEach((button) => button.classList.toggle('on', button.dataset.id === key));
    }
  });
  syncPickerIconColor(inputId);
}

function syncPickerIconColor(inputId) {
  const iconInputId = inputId.replace('IconColorInput', 'IconInput');
  const colorInputId = iconInputId.replace('IconInput', 'IconColorInput');
  const picker = document.querySelector(`.icon-picker[data-input="${iconInputId}"]`);
  const colorInput = $(colorInputId);
  const selected = picker && picker.querySelector('button.on');
  if (!selected || !colorInput) return;
  const color = colorInput.value;
  const colored = COLOR_KEYS.includes(color);
  selected.classList.toggle('has-icon-color', colored);
  selected.style.setProperty('--icon-color', colored ? `var(--${color})` : '');
}

function chooseIconColor(color, button) {
  const group = button.closest('.icon-color-swatches');
  if (!group) return;
  const inputId = group.dataset.iconColorInput;
  setIconColor(inputId, color);
  if (inputId === 'noteIconColorInput') {
    const note = ensureNote();
    note.iconColor = $(inputId).value;
    note.updated = Date.now();
    saveNoteNow();
    renderNoteHeader();
  }
}

function setPickerIcon(inputId, name, touched) {
  const input = $(inputId);
  input.value = name;
  input.dataset.touched = touched ? '1' : '0';
  const picker = document.querySelector(`.icon-picker[data-input="${inputId}"]`);
  picker.querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.id === name));
  syncPickerIconColor(inputId);
}

function iconTile(icon, color) {
  const key = ICON_COLOR_KEYS.includes(color) ? color : 'none';
  const colored = key !== 'none';
  return `<span class="tile${colored ? ' col' : ''}" ${colored ? `style="--k:var(--${key});color:var(--${key})"` : ''}><i data-lucide="${icon}"></i></span>`;
}

/* ---------- Habitudes & tâches ---------- */
const isTask = (h) => h.type === 'task';
const habitDone = (h) => (isTask(h) ? h.completedDates.length > 0 : h.completedDates.includes(getTodayISO()));
// Une tâche terminée un jour passé ne compte plus dans la journée en cours.
const activeToday = (h) => !isTask(h) || h.completedDates.length === 0 || h.completedDates.includes(getTodayISO());

function openHabitModal(id) {
  const h = id ? db.habits.find((x) => x.id === id) : null;
  $('habitModalTitle').textContent = h ? t('habit.edit') : t('habit.new');
  $('habitSubmitBtn').textContent = h ? t('common.save') : t('common.create');
  $('habitIdInput').value = h ? h.id : '';
  $('habitTitleInput').value = h ? h.title : '';
  $('habitTypeInput').value = h ? h.type : 'habit';
  $('habitTypeInput').disabled = !!h;
  $('habitCategoryInput').value = h ? h.category : 'Santé';
  setPickerIcon('habitIconInput', h ? h.icon : CAT_ICON[$('habitCategoryInput').value], !!h);
  setIconColor('habitIconColorInput', h ? h.iconColor : 'none');
  openModal('habitModal');
}

function handleHabitSubmit(e) {
  e.preventDefault();
  const id = $('habitIdInput').value;
  const title = $('habitTitleInput').value.trim();
  const category = $('habitCategoryInput').value;
  const icon = ICON_SET.has($('habitIconInput').value) ? $('habitIconInput').value : CAT_ICON[category];
  const iconColor = ICON_COLOR_KEYS.includes($('habitIconColorInput').value) ? $('habitIconColorInput').value : 'none';
  if (!title) return;
  if (id) {
    const h = db.habits.find((x) => x.id === id);
    if (h) Object.assign(h, { title, category, icon, iconColor });
    showToast(t('common.saved'));
  } else {
    db.habits.unshift({ id: 'h_' + uid(), title, type: $('habitTypeInput').value === 'task' ? 'task' : 'habit', category, icon, iconColor, completedDates: [], createdAt: getTodayISO() });
    showToast(t('habit.added'));
  }
  saveDb();
  renderAll();
  closeModal('habitModal');
}

function toggleHabit(id) {
  const h = db.habits.find((x) => x.id === id);
  if (!h) return;
  const today = getTodayISO();
  if (isTask(h)) h.completedDates = h.completedDates.length ? [] : [today];
  else h.completedDates = h.completedDates.includes(today) ? h.completedDates.filter((d) => d !== today) : [...h.completedDates, today];
  saveDb();
  ui.pop = id;
  renderAll();
  ui.pop = null;
}

function deleteWithUndo(list, id, label) {
  const idx = db[list].findIndex((x) => x.id === id);
  if (idx < 0) return;
  const [item] = db[list].splice(idx, 1);
  if (!saveDb()) { db[list].splice(idx, 0, item); return; }
  if (list === 'plans') void syncPlanReminder(item, true);
  renderAll();
  showToast(label, {
    label: t('common.undo'),
    fn: () => {
      db[list].splice(Math.min(idx, db[list].length), 0, item);
      if (!saveDb()) { db[list].splice(db[list].indexOf(item), 1); return; }
      if (list === 'plans') void syncPlanReminder(item);
      renderAll();
    }
  });
}

function setHabitFilter(filter) {
  ui.habitFilter = filter;
  document.querySelectorAll('#habitFilters button').forEach((b) => b.classList.toggle('on', b.dataset.id === filter));
  renderHabitsList();
  safeCreateIcons();
}

function habitRow(h, i, full) {
  const done = habitDone(h);
  const streak = isTask(h) ? 0 : computeStreak(h.completedDates);
  const showStreak = !isTask(h) && (full || streak > 0);
  return `
    <div class="row clickable colored ${done ? 'is-done' : ''} ${ui.pop === h.id ? 'pop' : ''}" data-act="toggle-habit" data-id="${h.id}" style="--i:${i};--k:${colorVar(HABIT_COLOR[h.category])}">
      <span class="check ${done ? 'on' : ''}"><i data-lucide="check"></i></span>
      ${iconTile(h.icon, h.iconColor)}
      <div class="main">
        <span class="title truncate">${escapeHTML(h.title)}</span>
        ${full ? `<span class="meta">${escapeHTML(catLabel(h.category))} • ${isTask(h) ? t('type.task') : t('type.habit')}</span>` : ''}
      </div>
      <div class="end">
        ${showStreak ? `<span class="badge"><i data-lucide="flame"></i>${streak}${t('unit.day')}</span>` : ''}
        ${full ? `
          <button class="icon-btn sm" data-act="edit-habit" data-id="${h.id}" aria-label="${t('common.edit')}"><i data-lucide="pencil"></i></button>
          <button class="icon-btn sm del" data-act="delete-habit" data-id="${h.id}" aria-label="${t('common.delete')}"><i data-lucide="trash-2"></i></button>` : ''}
      </div>
    </div>`;
}

function renderHabitsList() {
  const container = $('fullHabitsList');
  let items = db.habits.filter((h) => ui.habitFilter === 'all' || h.type === ui.habitFilter);
  items = [...items.filter((h) => !(isTask(h) && habitDone(h))), ...items.filter((h) => isTask(h) && habitDone(h))];
  container.innerHTML = items.length
    ? items.map((h, i) => habitRow(h, i, true)).join('')
    : `<div class="empty">${t('habits.empty')}</div>`;
}

/* ---------- Calendrier & événements ---------- */
const planStart = (p) => (p.allDay ? '' : p.time);
const sortPlans = (a, b) => planStart(a).localeCompare(planStart(b));
const plansOf = (iso) => db.plans.filter((p) => p.date === iso).sort(sortPlans);

function setPlanDate(iso) {
  ui.planDate = iso;
  ui.calMonth = iso.substring(0, 7);
  renderPlan();
  safeCreateIcons();
}

function nextHourTime() {
  const h = new Date().getHours() + 1;
  return `${pad(Math.min(h, 23))}:00`;
}

function alertLabel(n, allDay) {
  if (n < 0) return t('alert.none');
  if (allDay) return n === 0 ? t('alert.sameDay') : n === 1440 ? t('alert.dayBefore') : t('alert.2days');
  if (n === 0) return t('alert.atTime');
  if (n < 60) return t('alert.min', { n });
  if (n === 1440) return t('alert.day', { n: 1 });
  return t('alert.hour', { n: n / 60 });
}

function fillAlertOptions(allDay, selected) {
  const list = allDay ? ALERTS_ALLDAY : ALERTS_TIMED;
  const sel = $('planAlertInput');
  sel.innerHTML = list.map((n) => `<option value="${n}">${escapeHTML(alertLabel(n, allDay))}</option>`).join('');
  sel.value = list.includes(selected) ? String(selected) : '-1';
}

function syncPlanAllDay() {
  const allDay = $('planAllDayInput').checked;
  $('planTimes').classList.toggle('hidden', allDay);
  $('planTimeInput').required = !allDay;
  fillAlertOptions(allDay, Number($('planAlertInput').value));
}

function openPlanModal(id, presetDate) {
  const p = id ? db.plans.find((x) => x.id === id) : null;
  $('planModalTitle').textContent = p ? t('plan.edit') : t('plan.new');
  $('planSubmitBtn').textContent = p ? t('common.save') : t('common.add');
  $('planIdInput').value = p ? p.id : '';
  $('planTitleInput').value = p ? p.title : '';
  $('planDateInput').value = p ? p.date : (presetDate || ui.planDate);
  $('planAllDayInput').checked = p ? p.allDay : false;
  $('planTimeInput').value = p ? p.time : nextHourTime();
  $('planEndInput').value = p ? p.endTime : '';
  $('planTimes').classList.toggle('hidden', $('planAllDayInput').checked);
  $('planTimeInput').required = !$('planAllDayInput').checked;
  fillAlertOptions($('planAllDayInput').checked, p ? p.alert : -1);
  setPickerIcon('planIconInput', p ? p.icon : DEFAULT_PLAN_ICON, !!p);
  setIconColor('planIconColorInput', p ? p.iconColor : 'none');
  setPlanColor(p ? p.color : nextPlanColor());
  openModal('planModal');
}

const nextPlanColor = () => COLOR_KEYS[db.plans.length % 6];
function buildSwatches() {
  $('planSwatches').innerHTML = COLOR_KEYS.map((k) => `<button type="button" class="swatch" data-act="pick-color" data-id="${k}" style="--k:var(--${k})" aria-label="${k}"></button>`).join('');
}
function setPlanColor(k) {
  const key = COLOR_KEYS.includes(k) ? k : 'k1';
  $('planColorInput').value = key;
  document.querySelectorAll('#planSwatches .swatch').forEach((b) => b.classList.toggle('on', b.dataset.id === key));
}

function handlePlanSubmit(e) {
  e.preventDefault();
  const id = $('planIdInput').value;
  const title = $('planTitleInput').value.trim();
  const date = $('planDateInput').value;
  const allDay = $('planAllDayInput').checked;
  const time = allDay ? '' : $('planTimeInput').value;
  let endTime = allDay ? '' : $('planEndInput').value;
  if (endTime && endTime <= time) endTime = '';
  const alert = Number($('planAlertInput').value);
  const icon = ICON_SET.has($('planIconInput').value) ? $('planIconInput').value : DEFAULT_PLAN_ICON;
  const iconColor = ICON_COLOR_KEYS.includes($('planIconColorInput').value) ? $('planIconColorInput').value : 'none';
  const color = COLOR_KEYS.includes($('planColorInput').value) ? $('planColorInput').value : 'k1';
  if (!title || !validISO(date) || (!allDay && !TIME_RE.test(time))) return;

  if (id) {
    const p = db.plans.find((x) => x.id === id);
    if (p) {
      const hadPushReminder = p.pushScheduled;
      Object.assign(p, { title, date, allDay, time, endTime, alert, icon, iconColor, color, notified: false, pushScheduled: false });
      void syncPlanReminder(p, hadPushReminder && !pushEnabled);
    }
    showToast(t('common.saved'));
  } else {
    const plan = { id: 'p_' + uid(), date, title, icon, iconColor, color, allDay, time, endTime, alert, done: false, notified: false, pushScheduled: false };
    db.plans.push(plan);
    void syncPlanReminder(plan);
    showToast(t('plan.added'));
  }
  saveDb();
  setPlanDate(date);
  renderAll();
  closeModal('planModal');
  checkReminders();
}

function togglePlan(id) {
  const p = db.plans.find((x) => x.id === id);
  if (!p) return;
  p.done = !p.done;
  if (!p.done) { p.notified = false; p.pushScheduled = false; }
  void syncPlanReminder(p);
  saveDb();
  ui.pop = id;
  renderAll();
  ui.pop = null;
}

function planMeta(p) {
  if (p.allDay) return t('plan.allDay');
  return p.endTime ? `${p.time} – ${p.endTime}` : p.time;
}

function planRow(p, i, full) {
  return `
    <div class="row clickable colored ${p.done ? 'is-done' : ''} ${ui.pop === p.id ? 'pop' : ''}" data-act="plan-toggle" data-id="${p.id}" style="--i:${i};--k:${colorVar(p.color)}">
      <span class="check ${p.done ? 'on' : ''}"><i data-lucide="check"></i></span>
      ${iconTile(p.icon, p.iconColor)}
      <div class="main">
        <span class="title truncate">${escapeHTML(p.title)}</span>
        <span class="meta time-pill">${escapeHTML(planMeta(p))}${p.alert >= 0 ? `<span class="alarm" title="${t('plan.hasAlert')}"><i data-lucide="bell"></i></span>` : ''}</span>
      </div>
      ${full ? `<div class="end">
        <button class="icon-btn sm" data-act="plan-edit" data-id="${p.id}" aria-label="${t('common.edit')}"><i data-lucide="pencil"></i></button>
        <button class="icon-btn sm del" data-act="plan-delete" data-id="${p.id}" aria-label="${t('common.delete')}"><i data-lucide="trash-2"></i></button>
      </div>` : ''}
    </div>`;
}

function renderCalendar() {
  const [y, m] = ui.calMonth.split('-').map(Number);
  $('calLabel').textContent = cap(formatMonthYear(y, m - 1));
  $('calTodayBtn').classList.toggle('hidden', ui.planDate === getTodayISO() && ui.calMonth === getTodayISO().substring(0, 7));

  $('calDow').innerHTML = [1, 2, 3, 4, 5, 6, 0].map((d) => `<span>${escapeHTML(weekdayName(d, true).slice(0, 3))}</span>`).join('');

  const first = new Date(y, m - 1, 1);
  const offset = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(y, m, 0).getDate();
  const rows = Math.ceil((offset + daysInMonth) / 7);
  const start = addDays(toISO(first), -offset);
  const plansByDate = {};
  db.plans.forEach((p) => { (plansByDate[p.date] = plansByDate[p.date] || []).push(p); });
  const today = getTodayISO();
  let html = '';
  for (let i = 0; i < rows * 7; i++) {
    const iso = addDays(start, i);
    const items = (plansByDate[iso] || []).sort(sortPlans);
    const other = iso.substring(0, 7) !== ui.calMonth;
    html += `
      <button class="cal-day ${other ? 'other' : ''} ${iso === today ? 'today' : ''} ${iso === ui.planDate ? 'sel' : ''}" data-act="plan-day" data-id="${iso}">
        <span class="dn" ${items.length ? `style="--ring:${ringGradient(items)}"` : ''}>${parseISO(iso).getDate()}</span>
      </button>`;
  }
  $('calGrid').innerHTML = html;
}

// Un segment par événement (comme les statuts WhatsApp) ; gris quand l'événement est terminé.
function ringGradient(items) {
  const n = Math.min(items.length, 8);
  const seg = 360 / n;
  const gap = n > 1 ? Math.min(16, seg * 0.28) : 0;
  const stops = [];
  for (let i = 0; i < n; i++) {
    const p = items[i];
    const col = p.done ? 'var(--text-3)' : colorVar(p.color);
    const a = i * seg + gap / 2;
    const b = (i + 1) * seg - gap / 2;
    if (gap) stops.push(`transparent ${(i * seg).toFixed(1)}deg ${a.toFixed(1)}deg`);
    stops.push(`${col} ${a.toFixed(1)}deg ${b.toFixed(1)}deg`);
    if (gap) stops.push(`transparent ${b.toFixed(1)}deg ${((i + 1) * seg).toFixed(1)}deg`);
  }
  return `conic-gradient(${stops.join(',')})`;
}

function renderPlan() {
  const iso = ui.planDate;
  renderCalendar();
  $('dayTitle').textContent = fmtDayLong(iso);

  const items = plansOf(iso);
  const done = items.filter((p) => p.done).length;
  $('planCount').textContent = items.length ? t('plan.count', { d: done, t: items.length }) : '';
  $('planList').innerHTML = items.length
    ? items.map((p, i) => planRow(p, i, true)).join('')
    : `<div class="empty">${t('plan.empty')}</div>`;
}

function handleQuickPlan(e) {
  e.preventDefault();
  const input = $('quickPlanInput');
  const title = input.value.trim();
  if (!title) return;
  db.plans.push({ id: 'p_' + uid(), date: ui.planDate, title, icon: DEFAULT_PLAN_ICON, iconColor: 'none', color: nextPlanColor(), allDay: true, time: '', endTime: '', alert: -1, done: false, notified: false });
  input.value = '';
  saveDb();
  renderAll();
  input.focus({ preventScroll: true });
}

/* ---------- Rappels (notifications) ---------- */
const notifSupported = () => 'Notification' in window;
let pushConfigPromise = null;
let pushConfig = null;
let pushConfigFailed = false;
let pushEnabled = false;
let pushPromptPending = false;
let pushSetupRunning = false;

function isStandaloneApp() {
  return window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
}

function getPushInstallationId() {
  let id = localStorage.getItem(PUSH_INSTALLATION_KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(PUSH_INSTALLATION_KEY, id);
  }
  return id;
}

function loadPushConfig() {
  if (!pushConfigPromise) {
    pushConfigPromise = fetch('/api/notifications/config', { cache: 'no-store' }).then(async (response) => {
      if (!response.ok) throw new Error(`Notification configuration returned HTTP ${response.status}.`);
      pushConfig = await response.json();
      pushConfigFailed = false;
      return pushConfig;
    }).catch((error) => {
      pushConfigPromise = null;
      pushConfigFailed = true;
      throw error;
    });
  }
  return pushConfigPromise;
}

async function pushApi(path, body, method = 'POST') {
  const response = await fetch(`/api/notifications/${path}`, {
    method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body)
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || `Notification request returned HTTP ${response.status}.`);
  return result;
}

function decodeVapidKey(value) {
  const padding = '='.repeat((4 - value.length % 4) % 4);
  const base64 = (value + padding).replace(/-/g, '+').replace(/_/g, '/');
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
}

function updateNotifStatus() {
  const st = $('notifStatus');
  const btn = $('notifBtn');
  if (!st || !btn) return;
  let label, canEnable = false;
  if (!notifSupported()) label = t('notif.unsupported');
  else if (pushConfigFailed) { label = t('notif.unavailable'); canEnable = true; }
  else if (!pushConfig) label = t('notif.loading');
  else if (Notification.permission === 'denied') label = t('notif.blocked');
  else if (pushEnabled && Notification.permission === 'granted') label = t('notif.on');
  else if (!pushConfig.enabled && Notification.permission === 'granted') label = t('notif.localOnly');
  else if (!pushConfig.enabled) { label = t('notif.unavailable'); canEnable = true; }
  else { label = t('notif.off'); canEnable = true; }
  st.textContent = label;
  btn.classList.toggle('hidden', !canEnable);
  btn.disabled = pushSetupRunning;
}

async function requestNotifPermission() {
  if (!notifSupported()) return 'unsupported';
  if (Notification.permission === 'default') {
    await Notification.requestPermission();
  }
  updateNotifStatus();
  return Notification.permission;
}

async function enablePushNotifications() {
  if (pushSetupRunning) return;
  pushSetupRunning = true;
  updateNotifStatus();
  try {
    if (!notifSupported() || !('serviceWorker' in navigator) || !('PushManager' in window)) {
      showToast(t('notif.unsupported'));
      return;
    }

    const permission = await requestNotifPermission();
    if (permission !== 'granted') {
      showToast(permission === 'denied' ? t('notif.blocked') : t('toast.notifOff'));
      return;
    }

    let config;
    try { config = pushConfig || await loadPushConfig(); }
    catch (error) {
      console.error('Push service configuration is unavailable:', error);
      showToast(t('notif.localOnly'));
      return;
    }
    if (!config.enabled || !config.publicKey) {
      showToast(t('notif.localOnly'));
      return;
    }

    const registration = await navigator.serviceWorker.ready;
    let subscription = await registration.pushManager.getSubscription();
    if (!subscription) {
      subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: decodeVapidKey(config.publicKey)
      });
    }
    const installationId = getPushInstallationId();
    await pushApi('subscribe', { installationId, subscription: subscription.toJSON() }, 'PUT');
    pushEnabled = true;
    localStorage.setItem(PUSH_PROMPT_SEEN_KEY, '1');
    await syncAllPushReminders();
    showToast(t('toast.notifOn'));
    if ($('pushPromptModal').classList.contains('open')) closeModal('pushPromptModal');
  } catch (error) {
    console.error('Unable to enable push notifications:', error);
    showToast(t('notif.failed'));
  } finally {
    pushSetupRunning = false;
    updateNotifStatus();
  }
}

async function syncPlanReminder(plan, forceCancel = false, quiet = false) {
  if (!plan || (!pushEnabled && !plan.pushScheduled)) return false;
  const shouldCancel = forceCancel || plan.done || plan.alert < 0 || plan.notified || reminderAt(plan) <= Date.now();
  try {
    const config = pushConfig || await loadPushConfig();
    if (!config.enabled) {
      if (shouldCancel) plan.pushScheduled = false;
      return false;
    }
    const installationId = getPushInstallationId();
    if (shouldCancel) {
      await pushApi('reminder', { installationId, action: 'cancel', reminderId: plan.id });
      plan.pushScheduled = false;
    } else if (pushEnabled) {
      const reminder = `${plan.title} · ${plan.allDay ? t('rem.allDay') : planMeta(plan)}`;
      await pushApi('reminder', {
        installationId,
        action: 'upsert',
        reminder: {
          id: plan.id,
          title: plan.title,
          body: db.name ? t('notif.personal', { name: db.name, message: reminder }) : reminder,
          fireAt: reminderAt(plan)
        }
      });
      plan.pushScheduled = true;
    }
    if (db.plans.includes(plan)) saveDb();
    return true;
  } catch (error) {
    console.error(`Unable to sync reminder ${plan.id}:`, error);
    if (!quiet) showToast(t('notif.scheduleFail'));
    return false;
  }
}

async function syncAllPushReminders() {
  let failed = false;
  for (const plan of db.plans) {
    if (plan.done || plan.alert < 0 || plan.notified || reminderAt(plan) <= Date.now()) {
      if (plan.pushScheduled && !(await syncPlanReminder(plan, true, true))) failed = true;
      continue;
    }
    if (!plan.pushScheduled && !(await syncPlanReminder(plan, false, true))) failed = true;
  }
  if (failed) showToast(t('notif.scheduleFail'));
  saveDb();
}

async function initializePushNotifications() {
  try {
    const config = await loadPushConfig();
    if (config.enabled && notifSupported() && 'serviceWorker' in navigator && 'PushManager' in window &&
        Notification.permission === 'granted') {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      if (subscription) {
        await pushApi('subscribe', {
          installationId: getPushInstallationId(),
          subscription: subscription.toJSON()
        }, 'PUT');
        pushEnabled = true;
        await syncAllPushReminders();
      }
    }
    if (config.enabled && notifSupported() && Notification.permission === 'default' && isStandaloneApp() &&
        localStorage.getItem(PUSH_PROMPT_SEEN_KEY) !== '1') pushPromptPending = true;
  } catch (error) {
    console.error('Unable to initialize push notifications:', error);
  }
  updateNotifStatus();
  maybeShowPushPrompt();
}

function maybeShowPushPrompt() {
  if (!pushPromptPending || !pushConfig?.enabled || !isStandaloneApp() ||
      Notification.permission !== 'default' || localStorage.getItem(PUSH_PROMPT_SEEN_KEY) === '1') return;
  if ($('splash') || document.querySelector('.modal.open')) return;
  pushPromptPending = false;
  openModal('pushPromptModal');
}

async function systemNotify(p) {
  if (!notifSupported() || Notification.permission !== 'granted') return;
  const reminder = `${p.title} · ${p.allDay ? t('rem.allDay') : planMeta(p)}`;
  const body = db.name ? t('notif.personal', { name: db.name, message: reminder }) : reminder;
  const opts = { body, icon: './icon-192.png', badge: './icon-192.png', tag: 'space-' + p.id, data: { url: './index.html' } };
  try {
    const reg = 'serviceWorker' in navigator
      ? await Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(() => r(null), 1500))])
      : null;
    if (reg && reg.showNotification) { await reg.showNotification(p.title, opts); return; }
  } catch (e) { /* on tente la notification directe */ }
  try { new Notification(p.title, opts); } catch (e) { /* ignore */ }
}

const reminderAt = (p) => {
  const d = parseISO(p.date);
  const [h, mi] = (p.allDay ? ALL_DAY_HOUR : p.time).split(':').map(Number);
  d.setHours(h, mi, 0, 0);
  return d.getTime() - p.alert * 60000;
};

let pendingReminders = [];
function checkReminders() {
  const now = Date.now();
  let changed = false;
  for (const p of db.plans) {
    if (p.alert < 0 || p.done || p.notified) continue;
    const at = reminderAt(p);
    if (now < at) continue;
    p.notified = true;
    changed = true;
    if (now - at < 48 * 3600 * 1000) {
      pendingReminders.push(p.id);
      if (!p.pushScheduled) systemNotify(p);
    }
  }
  if (changed) { saveDb(); renderAll(); }
  if (pendingReminders.length && !document.querySelector('.modal.open')) showReminderModal();
}

function showReminderModal() {
  const ids = [...new Set(pendingReminders)];
  pendingReminders = [];
  const items = ids.map((id) => db.plans.find((p) => p.id === id)).filter((p) => p && !p.done);
  if (!items.length) return;
  $('reminderList').innerHTML = items.map((p) => `
    <div class="reminder-item" data-rid="${p.id}">
      <span class="tile"><i data-lucide="bell"></i></span>
      <div class="main"><b class="truncate">${escapeHTML(p.title)}</b><small>${escapeHTML(fmtDayShort(p.date))} • ${escapeHTML(planMeta(p))}</small></div>
      <button class="btn sm" data-act="rem-done" data-id="${p.id}">${t('rem.done')}</button>
    </div>`).join('');
  openModal('reminderModal');
}

/* ---------- Notes (comme l'app Notes de l'iPhone) ---------- */
const firstLine = (s) => (String(s).split('\n').map((x) => x.trim()).find(Boolean) || '');
const noteTitleOf = (n) => n.title.trim() || firstLine(n.body) || t('notes.untitled');
function notePreviewOf(n) {
  const lines = n.body.split('\n').map((x) => x.trim()).filter(Boolean);
  const rest = n.title.trim() ? lines : lines.slice(1);
  return rest[0] || t('notes.noText');
}
function noteDateLabel(ts) {
  const d = new Date(ts);
  const iso = toISO(d);
  const today = getTodayISO();
  if (iso === today) return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  if (iso > addDays(today, -7)) return cap(weekdayName(d.getDay()));
  return formatShortDate(d) + (d.getFullYear() !== new Date().getFullYear() ? ` ${d.getFullYear()}` : '');
}

function noteRow(n) {
  return `
    <button class="note-row" data-act="note-open" data-id="${n.id}">
      ${iconTile(n.icon, n.iconColor)}
      <span class="main"><b class="truncate">${escapeHTML(noteTitleOf(n))}</b><small class="truncate"><em>${escapeHTML(noteDateLabel(n.updated))}</em>${escapeHTML(notePreviewOf(n))}</small></span>
      ${n.image ? `<img class="note-thumb" alt="" src="${n.image}" />` : ''}
      ${n.pinned ? '<span class="pin"><i data-lucide="pin"></i></span>' : ''}
    </button>`;
}

function renderNotes() {
  const q = ui.noteQuery.trim().toLowerCase();
  let list = db.notes.filter((n) => !q || n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q));
  list = [...list].sort((a, b) => b.updated - a.updated);
  const box = $('notesList');
  if (!db.notes.length) { box.innerHTML = `<div class="empty" style="margin-top:18px">${t('notes.empty')}</div>`; return; }
  if (!list.length) { box.innerHTML = `<div class="empty" style="margin-top:18px">${t('notes.noResult')}</div>`; return; }

  const today = getTodayISO();
  const groupOf = (n) => {
    if (n.pinned) return 'pinned';
    const iso = toISO(new Date(n.updated));
    return iso === today ? 'today' : iso > addDays(today, -7) ? 'week' : 'earlier';
  };
  const titles = { pinned: t('notes.pinned'), today: t('notes.today'), week: t('notes.week'), earlier: t('notes.earlier') };
  box.innerHTML = ['pinned', 'today', 'week', 'earlier'].map((g) => {
    const items = list.filter((n) => groupOf(n) === g);
    return items.length ? `<h4 class="group-title">${titles[g]}</h4><div class="note-list">${items.map(noteRow).join('')}</div>` : '';
  }).join('');
}

function currentNote() { return ui.noteId ? db.notes.find((n) => n.id === ui.noteId) : null; }

function ensureNote() {
  let n = currentNote();
  if (!n) {
    n = { id: 'n_' + uid(), title: '', body: '', icon: ICON_SET.has($('noteIconInput').value) ? $('noteIconInput').value : DEFAULT_NOTE_ICON, iconColor: ICON_COLOR_KEYS.includes($('noteIconColorInput').value) ? $('noteIconColorInput').value : 'none', pinned: $('notePinBtn').classList.contains('on'), mood: 0, image: '', created: Date.now(), updated: Date.now() };
    db.notes.unshift(n);
    ui.noteId = n.id;
  }
  return n;
}

function renderNoteHeader() {
  const n = currentNote();
  const icon = n ? n.icon : (ICON_SET.has($('noteIconInput').value) ? $('noteIconInput').value : DEFAULT_NOTE_ICON);
  $('noteIconTile').innerHTML = `<i data-lucide="${icon}"></i>`;
  const iconColor = n ? n.iconColor : $('noteIconColorInput').value;
  const colored = COLOR_KEYS.includes(iconColor);
  $('noteIconTile').className = 'tile' + (colored ? ' col' : '');
  $('noteIconTile').style.setProperty('--k', colored ? `var(--${iconColor})` : '');
  const pinned = n ? n.pinned : $('notePinBtn').classList.contains('on');
  $('notePinBtn').classList.toggle('on', pinned);
  $('notePinBtn').setAttribute('aria-label', pinned ? t('note.unpin') : t('note.pin'));
  $('notePinBtn').setAttribute('title', pinned ? t('note.unpin') : t('note.pin'));
  $('notePinBtn').style.color = pinned ? 'var(--text)' : '';
  $('noteMeta').textContent = n ? `${fmtDayShort(toISO(new Date(n.updated)))} ${pad(new Date(n.updated).getHours())}:${pad(new Date(n.updated).getMinutes())}` : '';
  safeCreateIcons();
}

function openNote(id) {
  if (ui.tab !== 'notes') switchTab('notes');
  ui.noteId = id || null;
  const n = currentNote();
  $('noteTitleInput').value = n ? n.title : '';
  $('noteBodyInput').value = n ? n.body : '';
  setPickerIcon('noteIconInput', n ? n.icon : DEFAULT_NOTE_ICON, true);
  setIconColor('noteIconColorInput', n ? n.iconColor : 'none');
  $('notePinBtn').classList.toggle('on', n ? n.pinned : false);
  $('noteIconWrap').classList.add('hidden');
  $('noteSaved').textContent = '';
  $('notesListView').classList.add('hidden');
  $('noteEditorView').classList.remove('hidden');
  $('noteEditorView').setAttribute('aria-hidden', 'false');
  document.body.classList.add('note-editing');
  renderNoteHeader();
  renderNotePhoto();
  window.scrollTo({ top: 0, behavior: 'auto' });
  if (!n) setTimeout(() => $('noteTitleInput').focus({ preventScroll: true }), 100);
}

let noteTimer = null;
function saveNoteNow() {
  clearTimeout(noteTimer);
  const n = currentNote();
  if (!n) return;
  saveDb();
  $('noteSaved').textContent = t('note.saved');
  renderNotes();
  safeCreateIcons();
}
function handleNoteInput() {
  const n = ensureNote();
  n.title = $('noteTitleInput').value;
  n.body = $('noteBodyInput').value;
  n.updated = Date.now();
  clearTimeout(noteTimer);
  noteTimer = setTimeout(saveNoteNow, 350);
}

function closeNoteEditor() {
  clearTimeout(noteTimer);
  const n = currentNote();
  if (n && !n.title.trim() && !n.body.trim()) db.notes = db.notes.filter((x) => x.id !== n.id);
  ui.noteId = null;
  if (document.activeElement && $('noteEditorView').contains(document.activeElement)) document.activeElement.blur();
  document.body.classList.remove('note-editing');
  $('notesListView').classList.remove('hidden');
  $('noteEditorView').classList.add('hidden');
  $('noteEditorView').setAttribute('aria-hidden', 'true');
  saveDb();
  renderAll();
  window.scrollTo({ top: 0, behavior: 'auto' });
}

function toggleNotePin() {
  const n = ensureNote();
  n.pinned = !n.pinned;
  n.updated = Date.now();
  saveNoteNow();
  renderNoteHeader();
}
function deleteCurrentNote() {
  const id = ui.noteId;
  closeNoteEditor();
  if (id) deleteWithUndo('notes', id, t('note.deleted'));
}

function renderNotePhoto() {
  const n = currentNote();
  const box = $('notePhotoPrev');
  if (n && n.image) { box.querySelector('img').src = n.image; box.classList.remove('hidden'); }
  else { box.classList.add('hidden'); box.querySelector('img').removeAttribute('src'); }
}

/* ---------- Photos (réduites avant d'être enregistrées pour ne pas remplir le stockage) ---------- */
function compressImage(file, maxSide = 800, quality = 0.65) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.width * scale));
        c.height = Math.max(1, Math.round(img.height * scale));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        let url = c.toDataURL('image/jpeg', quality);
        if (url.length > 380000 && quality > 0.4) { resolve(compressImage(file, Math.round(maxSide * 0.75), quality - 0.15)); return; }
        resolve(url);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

async function onPhotoChosen(e) {
  const file = e.target.files[0];
  const target = ui.photoTarget;
  e.target.value = '';
  if (!file) return;
  try {
    const url = await compressImage(file, target === 'debt' ? 320 : 800);
    if (target === 'debt') {
      if (!$('debtModal').classList.contains('open')) return;
      if (url.length > 400000) throw new Error('Photo is too large to save.');
      debtPhoto = url;
      renderDebtPhoto();
    } else if (target === 'note') {
      const n = ensureNote();
      n.image = url;
      n.updated = Date.now();
      saveNoteNow();
      renderNotePhoto();
    } else {
      ui.moodPhoto = url;
      renderMood();
    }
    safeCreateIcons();
  } catch (err) {
    showToast(t('toast.photoFail'));
  }
}

/* ---------- Mood : on l'enregistre à chaque ouverture, avec une note et une photo facultatives ---------- */
const moodLabel = (v) => t('mood.m' + v);

function lastMoodOfDay(iso) {
  const list = db.moods.filter((m) => toISO(new Date(m.ts)) === iso);
  return list.length ? list[list.length - 1] : null;
}

function renderMood() {
  $('moodFaces').classList.toggle('picked', !!ui.moodPick);
  $('moodFaces').innerHTML = MOODS.map((m) => `
    <button class="mood-face ${ui.moodPick === m.v ? 'on' : ''}" data-act="mood-pick" data-id="${m.v}" style="--k:var(--${m.k})" aria-label="${escapeHTML(moodLabel(m.v))}">
      <span class="f"><i data-lucide="${m.icon}"></i></span><span class="l">${escapeHTML(moodLabel(m.v))}</span>
    </button>`).join('');

  const saved = !!ui.moodSavedNoteId;
  $('moodQ').classList.toggle('hidden', !!ui.moodPick);
  $('moodNoteBox').classList.toggle('hidden', !ui.moodPick || saved);
  $('moodSaved').classList.toggle('hidden', !saved);
  $('moodSavedText').textContent = t('mood.saved');
  const prev = $('moodPhotoPrev');
  if (ui.moodPhoto) { prev.querySelector('img').src = ui.moodPhoto; prev.classList.remove('hidden'); }
  else { prev.classList.add('hidden'); prev.querySelector('img').removeAttribute('src'); }

  const last = lastMoodOfDay(getTodayISO());
  const d = last ? new Date(last.ts) : null;
  $('moodLast').textContent = last ? t('mood.last', { mood: moodLabel(last.mood), time: `${pad(d.getHours())}:${pad(d.getMinutes())}` }) : '';

  $('moodWeek').innerHTML = [6, 5, 4, 3, 2, 1, 0].map((n) => {
    const iso = daysAgoISO(n);
    const m = lastMoodOfDay(iso);
    const mm = m ? moodOf(m.mood) : null;
    return `<div class="mw ${n === 0 ? 'today' : ''}"><span class="c ${mm ? '' : 'none'}" ${mm ? `style="--k:var(--${mm.k})"` : ''}>${mm ? `<i data-lucide="${mm.icon}"></i>` : ''}</span><span class="d">${escapeHTML(weekdayName(parseISO(iso).getDay(), true).slice(0, 3))}</span></div>`;
  }).join('');
}

function pickMood(v) {
  let entry = ui.moodEntryId ? db.moods.find((x) => x.id === ui.moodEntryId) : null;
  if (!entry || ui.moodSavedNoteId) {
    entry = { id: 'm_' + uid(), ts: Date.now(), mood: v, noteId: '' };
    db.moods.push(entry);
    ui.moodEntryId = entry.id;
    ui.moodSavedNoteId = null;
    $('moodNote').value = '';
    ui.moodPhoto = '';
  } else {
    entry.mood = v;
  }
  ui.moodPick = v;
  saveDb();
  renderMood();
  safeCreateIcons();
}

function saveMoodNote() {
  const v = ui.moodPick;
  const m = moodOf(v);
  if (!m) return;
  const entry = db.moods.find((x) => x.id === ui.moodEntryId);
  const note = {
    id: 'n_' + uid(), title: t('mood.noteTitle', { mood: moodLabel(v) }), body: $('moodNote').value.trim(), icon: m.icon, iconColor: m.k, pinned: false,
    mood: v, image: ui.moodPhoto || '', created: Date.now(), updated: Date.now()
  };
  db.notes.unshift(note);
  if (entry) entry.noteId = note.id;
  ui.moodSavedNoteId = note.id;
  ui.moodPhoto = '';
  $('moodNote').value = '';
  saveDb();
  renderAll();
  showToast(t('toast.moodSaved'));
}

/* ---------- Dépenses ---------- */
const isSavingKind = () => $('expenseKindInput').value === 'saving';

function updateSourceHint() {
  const exclude = $('expenseIdInput').value || null;
  $('sourceHint').textContent = $('expenseSourceInput').value === 'savings' ? t('source.available', { amount: formatCurrency(savingsBalance(exclude)) }) : '';
}

function setExpenseSource(src) {
  $('expenseSourceInput').value = src;
  $('src-budget').classList.toggle('on', src === 'budget');
  $('src-savings').classList.toggle('on', src === 'savings');
  updateSourceHint();
}

function setExpenseKind(kind) {
  $('expenseKindInput').value = kind;
  $('kind-expense').classList.toggle('on', kind === 'expense');
  $('kind-saving').classList.toggle('on', kind === 'saving');
  $('expenseCategoryWrap').classList.toggle('hidden', kind === 'saving');
  $('expenseSourceWrap').classList.toggle('hidden', kind === 'saving');
  if (kind === 'saving') setExpenseSource('budget');
  if ($('expenseIconInput').dataset.touched !== '1') {
    setPickerIcon('expenseIconInput', kind === 'saving' ? CAT_ICON['Épargne'] : CAT_ICON[$('expenseCategoryInput').value], false);
  }
}

function openExpenseModal(id) {
  const e = id ? db.expenses.find((x) => x.id === id) : null;
  $('expenseModalTitle').textContent = e ? t('exp.edit') : t('exp.new');
  $('expenseSubmitBtn').textContent = e ? t('common.save') : t('common.add');
  $('expenseIdInput').value = e ? e.id : '';
  $('expenseAmountInput').value = e ? e.amount : '';
  $('expenseTitleInput').value = e ? e.title : '';
  $('expenseCategoryInput').value = e && !isSaving(e) ? e.category : 'Nourriture';
  $('expenseDateInput').value = e ? e.date : getTodayISO();
  $('expenseDateInput').max = getTodayISO();
  $('expenseIconInput').dataset.touched = '0';
  setExpenseKind(e ? e.kind : 'expense');
  setExpenseSource(e && paidFromSavings(e) ? 'savings' : 'budget');
  setPickerIcon('expenseIconInput', e ? e.icon : (isSavingKind() ? CAT_ICON['Épargne'] : CAT_ICON[$('expenseCategoryInput').value]), !!e);
  setIconColor('expenseIconColorInput', e ? e.iconColor : 'none');
  openModal('expenseModal');
}

function handleExpenseSubmit(e) {
  e.preventDefault();
  const id = $('expenseIdInput').value;
  const amount = Math.round(parseFloat($('expenseAmountInput').value) * 100) / 100;
  const title = $('expenseTitleInput').value.trim();
  const kind = isSavingKind() ? 'saving' : 'expense';
  const category = kind === 'saving' ? 'Épargne' : $('expenseCategoryInput').value;
  const date = $('expenseDateInput').value;
  const icon = ICON_SET.has($('expenseIconInput').value) ? $('expenseIconInput').value : CAT_ICON[category];
  const iconColor = ICON_COLOR_KEYS.includes($('expenseIconColorInput').value) ? $('expenseIconColorInput').value : 'none';
  const fromSavings = kind === 'expense' && $('expenseSourceInput').value === 'savings';
  if (!Number.isFinite(amount) || amount <= 0 || !title || !validISO(date)) return;

  // L'épargne ne peut pas descendre sous zéro
  const available = savingsBalance(id || null);
  if (fromSavings && amount > available + 1e-9) { showToast(t('err.noSavings', { amount: formatCurrency(available) })); return; }
  if (id) {
    const old = db.expenses.find((v) => v.id === id);
    const newBalance = available + (kind === 'saving' ? amount : fromSavings ? -amount : 0);
    if (old && isSaving(old) && newBalance < -1e-9) { showToast(t('err.depositUsed')); return; }
  }

  if (id) {
    const x = db.expenses.find((v) => v.id === id);
    if (x) Object.assign(x, { kind, amount, title, category, date, icon, iconColor, fromSavings });
  } else {
    db.expenses.unshift({ id: 'e_' + uid(), kind, amount, title, category, icon, iconColor, date, fromSavings });
  }
  saveDb();
  ui.viewMonth = date.substring(0, 7);
  renderAll();
  closeModal('expenseModal');

  const todaySpent = sum(budgetExpenses().filter((x) => x.date === getTodayISO()));
  if (kind === 'expense' && !fromSavings && db.dailyLimit > 0 && todaySpent > db.dailyLimit) showToast(t('exp.overLimit'));
  else showToast(id ? t('common.saved') : kind === 'saving' ? t('saving.added') : t('exp.added'));
}

function deleteExpense(id) {
  const x = db.expenses.find((v) => v.id === id);
  if (!x) return;
  if (isSaving(x) && savingsBalance() - x.amount < -1e-9) { showToast(t('err.depositUsed')); return; }
  deleteWithUndo('expenses', id, t('exp.deleted'));
}

function changeViewMonth(delta) {
  const current = getTodayISO().substring(0, 7);
  const next = shiftMonth(ui.viewMonth || current, delta);
  if (next > current) return;
  ui.viewMonth = next;
  renderExpensesList();
  safeCreateIcons();
}

function setExpenseFilter(cat) {
  ui.expenseFilter = cat;
  document.querySelectorAll('#expenseFilters .chip').forEach((b) => b.classList.toggle('on', b.dataset.id === cat));
  renderExpensesList();
  safeCreateIcons();
}

function renderGoals(monthSavings) {
  const goal = db.savingsGoal || 0;
  $('goalSavingsBody').innerHTML = goal > 0 ? (() => {
    const pct = Math.max(0, Math.min(100, Math.round((monthSavings / goal) * 100)));
    return `
      <div class="kv"><span style="color:var(--text)">${formatCurrency(monthSavings)} <span class="c-muted" style="font-weight:400">/ ${formatCurrency(goal)}</span></span><span>${pct}%</span></div>
      <div class="meter" style="margin:0"><i style="width:${pct}%"></i></div>
      <p class="hint">${monthSavings >= goal ? t('goal.reached') : t('goal.left', { amount: formatCurrency(goal - monthSavings) })}</p>`;
  })() : `<p class="hint">${t('goal.none')}</p>`;

  const limit = db.dailyLimit || 0;
  $('goalDailyBody').innerHTML = limit > 0 ? (() => {
    const spent = sum(budgetExpenses().filter((e) => e.date === getTodayISO()));
    const pct = Math.min(100, Math.round((spent / limit) * 100));
    const over = spent > limit;
    return `
      <div class="kv"><span style="color:var(--text)">${formatCurrency(spent)} <span class="c-muted" style="font-weight:400">/ ${formatCurrency(limit)}</span></span><span>${pct}%</span></div>
      <div class="meter ${over ? 'red' : pct >= 80 ? 'amber' : ''}" style="margin:0"><i style="width:${pct}%"></i></div>
      <p class="hint" style="${over ? 'color:var(--text);font-weight:700' : ''}">${over ? t('limit.over', { amount: formatCurrency(spent - limit) }) : t('limit.left', { amount: formatCurrency(limit - spent) })}</p>`;
  })() : `<p class="hint">${t('limit.none')}</p>`;
}

function renderMonthHistory(selectedKey) {
  const current = getTodayISO().substring(0, 7);
  const data = [5, 4, 3, 2, 1, 0].map((i) => shiftMonth(current, -i)).map((k) => ({
    key: k,
    spent: sum(budgetExpenses().filter((e) => e.date.startsWith(k))),
    saved: savingsChange(db.expenses.filter((e) => e.date.startsWith(k)))
  }));
  const max = Math.max(1, ...data.map((d) => Math.max(d.spent, Math.abs(d.saved))));
  $('monthHistory').innerHTML = data.map((d) => {
    const hs = d.spent > 0 ? Math.max(4, Math.round((d.spent / max) * 100)) : 0;
    const hv = d.saved !== 0 ? Math.max(4, Math.round((Math.abs(d.saved) / max) * 100)) : 0;
    return `
      <button data-act="set-month" data-id="${d.key}" class="${d.key === selectedKey ? 'on' : ''}" aria-label="${escapeHTML(monthLabelOf(d.key))}: ${escapeHTML(t('legend.spent'))} ${escapeHTML(formatCurrency(d.spent))}, ${escapeHTML(t('legend.saved'))} ${escapeHTML(formatCurrency(d.saved))}">
        <div class="bars"><i style="height:${hs}%;background:var(--k4)"></i><i style="height:${hv}%;background:var(--${d.saved < 0 ? 'k6' : 'k2'})"></i></div>
        <span class="m">${escapeHTML(monthLabelOf(d.key, true))}</span>
      </button>`;
  }).join('');
}

/* ---------- Dettes et paiements ---------- */
let debtPhoto = '';
const debtPaidCents = (debt) => debt.payments.reduce((total, payment) => total + Math.round(payment.amount * 100), 0);
const debtRemainingCents = (debt) => Math.round(debt.amount * 100) - debtPaidCents(debt);

function renderDebtPhoto() {
  const image = $('debtPhotoPreview');
  image.classList.toggle('hidden', !debtPhoto);
  if (debtPhoto) image.src = debtPhoto;
  else image.removeAttribute('src');
}

function openDebtModal(id) {
  const debt = db.debts.find((item) => item.id === id);
  $('debtIdInput').value = debt ? debt.id : '';
  $('debtNameInput').value = debt ? debt.name : '';
  $('debtDirectionInput').value = debt ? debt.direction : 'owe';
  $('debtDirectionInput').disabled = !!(debt && debt.payments.length);
  $('debtAmountInput').value = debt ? debt.amount : '';
  debtPhoto = debt ? debt.image : '';
  renderDebtPhoto();
  openModal('debtModal');
}

function handleDebtSubmit(event) {
  event.preventDefault();
  const debt = db.debts.find((item) => item.id === $('debtIdInput').value);
  const name = $('debtNameInput').value.trim().slice(0, 120);
  const direction = $('debtDirectionInput').value;
  const cents = Math.round(Number($('debtAmountInput').value) * 100);
  if (!name || !['owe', 'owed'].includes(direction) || (debt && debt.payments.length && direction !== debt.direction) ||
      !Number.isSafeInteger(cents) || cents <= 0 ||
      (debt && cents < debtPaidCents(debt))) {
    showToast(t('debt.invalid'));
    return;
  }
  const previous = debt ? { ...debt } : null;
  const savedDebt = debt || { id: 'd_' + uid(), payments: [] };
  Object.assign(savedDebt, { name, direction, amount: cents / 100, image: debtPhoto });
  if (!debt) db.debts.push(savedDebt);
  if (!saveDb()) {
    if (debt) Object.assign(debt, previous);
    else db.debts.pop();
    return;
  }
  closeModal('debtModal');
  renderAll();
  showToast(t('common.saved'));
}

function openDebtPayment(id) {
  const debt = db.debts.find((item) => item.id === id);
  if (!debt || debtRemainingCents(debt) <= 0) return;
  $('debtPaymentId').value = id;
  $('debtPaymentAmount').value = '';
  $('debtPaymentAmount').max = (debtRemainingCents(debt) / 100).toFixed(2);
  $('debtPaymentDate').value = getTodayISO();
  $('debtPaymentRemaining').textContent = `${debt.name} · ${t('debt.remaining')}: ${formatCurrency(debtRemainingCents(debt) / 100)}`;
  openModal('debtPaymentModal');
}

function handleDebtPayment(event) {
  event.preventDefault();
  const debt = db.debts.find((item) => item.id === $('debtPaymentId').value);
  const cents = Math.round(Number($('debtPaymentAmount').value) * 100);
  const date = $('debtPaymentDate').value;
  if (!debt || !Number.isSafeInteger(cents) || cents <= 0 || cents > debtRemainingCents(debt) || !validISO(date)) {
    showToast(t('debt.invalidPayment'));
    return;
  }
  debt.payments.push({ id: 'dp_' + uid(), amount: cents / 100, date });
  if (!saveDb()) { debt.payments.pop(); return; }
  closeModal('debtPaymentModal');
  renderAll();
  if (debtRemainingCents(debt) === 0) {
    if (debt.direction === 'owe') showToast(t('debt.congratsPaid'));
    else void openDebtPdf(debt.id);
  } else showToast(t('common.saved'));
}

async function deleteDebtPayment(debtId, paymentId) {
  const debt = db.debts.find((item) => item.id === debtId);
  if (!debt || !debt.payments.some((payment) => payment.id === paymentId)) return;
  if (!(await confirmInApp(t('debt.confirmPaymentDelete'), true))) return;
  const previous = debt.payments;
  debt.payments = debt.payments.filter((payment) => payment.id !== paymentId);
  if (!saveDb()) { debt.payments = previous; return; }
  renderAll();
}

function renderDebtSection() {
  const previousMonth = shiftMonth(getTodayISO().substring(0, 7), -1);
  $('monthlySummaryTitle').textContent = t('debt.monthSummary', { month: monthLabelOf(previousMonth) });
  $('monthlySummarySpent').textContent = formatCurrency(sum(budgetExpenses().filter((item) => item.date.startsWith(previousMonth))));
  $('monthlySummarySaved').textContent = formatCurrency(savingsChange(db.expenses.filter((item) => item.date.startsWith(previousMonth))));
  const total = (direction) => db.debts.filter((debt) => debt.direction === direction).reduce((n, debt) => n + debtRemainingCents(debt), 0) / 100;
  $('debtOwedTotal').textContent = formatCurrency(total('owe'));
  $('debtReceivableTotal').textContent = formatCurrency(total('owed'));
  $('debtsList').innerHTML = db.debts.length ? db.debts.map((debt) => {
    const remaining = debtRemainingCents(debt);
    const photo = debt.image ? `<img class="debt-photo" src="${debt.image}" alt="">` : iconTile('user', 'none');
    const history = debt.payments.length ? `<div class="debt-history"><strong>${escapeHTML(t('debt.history'))}</strong>${debt.payments.map((payment) =>
      `<div class="kv"><span>${escapeHTML(t(debt.direction === 'owe' ? 'debt.paymentSent' : 'debt.paymentReceived'))} · ${escapeHTML(payment.date)} · ${formatCurrency(payment.amount)}</span><button type="button" class="icon-btn sm del" data-act="debt-payment-delete" data-id="${debt.id}" data-payment-id="${payment.id}" aria-label="${escapeHTML(t('debt.deletePayment'))}"><i data-lucide="trash-2"></i></button></div>`).join('')}</div>` : '';
    return `<div class="debt-item"><div class="debt-heading">${photo}<div class="main"><strong>${escapeHTML(debt.name)}</strong><div class="hint">${escapeHTML(t(debt.direction === 'owe' ? 'debt.iOwe' : 'debt.owedToMe'))}</div></div><strong>${formatCurrency(remaining / 100)}</strong></div>
      <div class="hint">${escapeHTML(t('debt.original'))}: ${formatCurrency(debt.amount)} · ${escapeHTML(t('debt.paid'))}: ${formatCurrency(debtPaidCents(debt) / 100)}</div>
      ${history}<div class="debt-actions">${remaining > 0 ? `<button type="button" class="btn sm" data-act="debt-pay" data-id="${debt.id}">${escapeHTML(t('debt.payment'))}</button>` : `<span class="hint">${escapeHTML(t('debt.settled'))}</span>`}<button type="button" class="btn sm" data-act="debt-pdf" data-id="${debt.id}">${escapeHTML(t(remaining === 0 ? 'debt.receipt' : 'debt.statement'))}</button><button type="button" class="btn sm" data-act="debt-edit" data-id="${debt.id}">${escapeHTML(t('common.edit'))}</button><button type="button" class="btn sm danger" data-act="debt-delete" data-id="${debt.id}">${escapeHTML(t('common.delete'))}</button></div></div>`;
  }).join('') : `<div class="empty">${escapeHTML(t('debt.empty'))}</div>`;
}

function renderExpensesList() {
  const container = $('expensesList');
  const today = getTodayISO();
  const key = ui.viewMonth || today.substring(0, 7);

  const monthExpenses = budgetExpenses().filter((e) => e.date.startsWith(key));
  const monthTotal = sum(monthExpenses);
  const monthSavings = savingsChange(db.expenses.filter((e) => e.date.startsWith(key)));
  const monthViaSavings = sum(db.expenses.filter((e) => paidFromSavings(e) && e.date.startsWith(key)));
  $('expenseTotalMonthCard').textContent = formatCurrency(monthTotal);
  $('expenseSavingsMonthCard').textContent = formatCurrency(monthSavings);
  $('expenseSavingsBalanceCard').textContent = formatCurrency(savingsBalance());
  $('expensePaidBySavingsCard').textContent = formatCurrency(monthViaSavings);
  $('expensePaidBySavingsRow').classList.toggle('hidden', monthViaSavings === 0);

  $('viewMonthLabel').textContent = monthLabelOf(key);
  $('viewMonthNext').disabled = key >= today.substring(0, 7);

  renderDebtSection();
  renderGoals(monthSavings);
  renderMonthHistory(key);

  const totals = {};
  monthExpenses.forEach((e) => { totals[e.category] = (totals[e.category] || 0) + e.amount; });
  if (monthTotal === 0) {
    $('categorySegmentBar').innerHTML = '';
    $('categoryLegend').innerHTML = `<span>${t('exp.noSpend')}</span>`;
  } else {
    $('categorySegmentBar').innerHTML = Object.entries(totals).map(([cat, v]) =>
      `<div style="width:${((v / monthTotal) * 100).toFixed(1)}%;background:${CAT_COLORS[cat] || 'var(--c3)'}"></div>`).join('');
    $('categoryLegend').innerHTML = Object.entries(totals).map(([cat, v]) =>
      `<span class="i"><i class="d" style="background:${CAT_COLORS[cat] || 'var(--c3)'}"></i>${escapeHTML(catLabel(cat))} (${formatCurrency(v)})</span>`).join('');
  }

  let items = db.expenses.filter((e) => e.date.startsWith(key));
  if (ui.expenseFilter !== 'all') items = items.filter((e) => e.category === ui.expenseFilter);
  items.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

  container.innerHTML = items.length ? items.map((x, i) => {
    const saving = isSaving(x);
    const via = paidFromSavings(x);
    return `
      <div class="row" style="--i:${i};--k:${CAT_COLORS[x.category] || 'var(--k7)'}">
        ${iconTile(x.icon, x.iconColor)}
        <div class="main">
          <span class="title truncate">${escapeHTML(x.title)}</span>
          <span class="meta">${escapeHTML(fmtDayShort(x.date))} • ${escapeHTML(catLabel(x.category))}${via ? ` • ${t('exp.fromSavings')}` : ''}</span>
        </div>
        <div class="end">
          <span class="amount" style="margin-right:4px">${saving ? '+' : '−'}${formatCurrency(x.amount)}</span>
          <button class="icon-btn sm" data-act="edit-expense" data-id="${x.id}" aria-label="${t('common.edit')}"><i data-lucide="pencil"></i></button>
          <button class="icon-btn sm del" data-act="delete-expense" data-id="${x.id}" aria-label="${t('common.delete')}"><i data-lucide="trash-2"></i></button>
        </div>
      </div>`;
  }).join('') : `<div class="empty">${t('exp.empty')}</div>`;
}

/* ---------- Réglages ---------- */
function saveGoals() {
  const g = parseFloat($('goalSavingsInput').value);
  const l = parseFloat($('goalDailyInput').value);
  db.savingsGoal = Number.isFinite(g) && g > 0 ? g : 0;
  db.dailyLimit = Number.isFinite(l) && l > 0 ? l : 0;
  saveDb();
  renderAll();
  closeModal('goalsModal');
  showToast(t('goals.saved'));
}

function saveMonthlyBudget() {
  const val = parseFloat($('monthlyBudgetSettingInput').value);
  if (Number.isFinite(val) && val >= 0) {
    db.monthlyBudget = val;
    saveDb();
    renderAll();
    closeModal('settingsModal');
    showToast(t('toast.budget'));
  }
}

function saveName(value) {
  const name = String(value || '').trim().slice(0, 40);
  if (!name) {
    showToast(t('name.required'));
    return false;
  }
  db.name = name;
  writeProfileName(name);
  saveDb();
  if (pushEnabled) {
    db.plans.forEach((plan) => { if (!plan.done && plan.alert >= 0 && !plan.notified) plan.pushScheduled = false; });
    void syncAllPushReminders();
  }
  renderDashboard();
  $('nameSettingInput').value = name;
  return true;
}

function saveNameFromSettings() {
  if (saveName($('nameSettingInput').value)) showToast(t('common.saved'));
}

function saveCurrency() {
  const val = $('currencySettingInput').value;
  if (!CURRENCIES[val]) return;
  db.currency = val;
  saveDb();
  renderAll();
  showToast(t('toast.currency'));
}

function changeLanguage(code) {
  setLang(code);
  buildIconColorSwatches();
  initHeaderDate();
  renderSettings();
  renderAll();
}

function exportDataJSON() {
  const exportDb = { ...db, plans: db.plans.map(({ pushScheduled, ...plan }) => plan) };
  const blob = new Blob([JSON.stringify(exportDb, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `space_donnees_${getTodayISO()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast(t('toast.jsonOk'));
}

function importDataJSON(event) {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async (e) => {
    try {
      const parsed = JSON.parse(e.target.result);
      if (!parsed || typeof parsed !== 'object' || !(Array.isArray(parsed.habits) || Array.isArray(parsed.expenses) || Array.isArray(parsed.debts) || Array.isArray(parsed.plans))) {
        showToast(t('toast.badFile'));
        return;
      }
      if (!(await confirmInApp(t('confirm.import')))) return;
      let cancellationFailed = false;
      for (const plan of db.plans.filter((item) => item.pushScheduled)) {
        if (!(await syncPlanReminder(plan, true, true))) cancellationFailed = true;
      }
      db = sanitizeDb(parsed, false);
      db.name = readProfileName() || db.name;
      saveDb();
      if (pushEnabled) await syncAllPushReminders();
      resetUi();
      renderSettings();
      renderAll();
      closeModal('settingsModal');
      showToast(t('toast.restored'));
      if (cancellationFailed) showToast(t('notif.scheduleFail'));
    } catch (err) {
      showToast(t('toast.badJson'));
    }
  };
  reader.readAsText(file);
}

async function resetData() {
  if (!(await confirmInApp(t('confirm.reset'), true))) return;
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch (error) {
    console.error('Unable to reset local data.', error);
    showToast(t('toast.resetFailed'));
    return;
  }
  location.reload();
}

function renderSettings() {
  $('nameSettingInput').value = db.name;
  $('monthlyBudgetSettingInput').value = db.monthlyBudget;
  $('currencySettingInput').value = db.currency;
  document.querySelectorAll('#langSeg button').forEach((b) => b.classList.toggle('on', b.dataset.id === LANG));
  updateNotifStatus();
}

/* ---------- Historique (heatmap) ---------- */
const HM_WEEKS = 20;

function renderHeatmap() {
  const grid = $('heatmapGrid');
  if (ui.heatmapHabit !== 'all' && !db.habits.some((h) => h.id === ui.heatmapHabit)) ui.heatmapHabit = 'all';
  const select = $('heatmapHabitSelect');
  select.innerHTML = `<option value="all">${t('habits.allHabits')}</option>` +
    db.habits.map((h) => `<option value="${h.id}">${escapeHTML(h.title)}</option>`).join('');
  select.value = ui.heatmapHabit;
  const habit = ui.heatmapHabit === 'all' ? null : db.habits.find((h) => h.id === ui.heatmapHabit);

  $('hmDays').innerHTML = [1, '', 3, '', 5, '', ''].map((d) => `<span>${d === '' ? '' : escapeHTML(weekdayName(d, true).slice(0, 3))}</span>`).join('');

  const todayIso = getTodayISO();
  const start = addDays(mondayOf(todayIso), -(HM_WEEKS - 1) * 7);

  const dayInfo = (iso) => {
    const one = (h) => {
      const d = h.completedDates.includes(iso);
      if (isTask(h)) return d ? { done: 1, total: 1 } : { done: 0, total: 0 };
      return { done: d ? 1 : 0, total: d || h.createdAt <= iso ? 1 : 0 };
    };
    if (habit) return one(habit);
    return db.habits.reduce((acc, h) => { const r = one(h); return { done: acc.done + r.done, total: acc.total + r.total }; }, { done: 0, total: 0 });
  };

  let cells = '', months = '', lastLabelCol = -10, prevMonth = -1, activeDays = 0;
  for (let w = 0; w < HM_WEEKS; w++) {
    const monday = parseISO(addDays(start, w * 7));
    if (monday.getMonth() !== prevMonth && (w === 0 || w - lastLabelCol >= 3)) {
      months += `<span style="grid-column:${w + 1}">${escapeHTML(monthName(monday.getMonth(), true))}</span>`;
      lastLabelCol = w;
    }
    prevMonth = monday.getMonth();
    for (let r = 0; r < 7; r++) {
      const iso = addDays(start, w * 7 + r);
      if (iso > todayIso) { cells += `<div class="hm-cell future"></div>`; continue; }
      const { done, total } = dayInfo(iso);
      let level = 0;
      if (total > 0 && done > 0) {
        const pct = done / total;
        level = pct <= 0.25 ? 1 : pct <= 0.5 ? 2 : pct <= 0.75 ? 3 : 4;
        activeDays++;
      }
      cells += `<div class="hm-cell l${level}${iso === todayIso ? ' today' : ''}${iso === ui.heatmapSel ? ' sel' : ''}" data-act="hm-day" data-id="${iso}"></div>`;
    }
  }
  grid.style.gridTemplateColumns = `repeat(${HM_WEEKS}, 1fr)`;
  grid.innerHTML = cells;
  $('heatmapMonths').style.gridTemplateColumns = `repeat(${HM_WEEKS}, 1fr)`;
  $('heatmapMonths').innerHTML = months;

  const detail = $('heatmapDetail');
  if (ui.heatmapSel) {
    const { done, total } = dayInfo(ui.heatmapSel);
    const result = habit ? (done ? t('hm.done') : t('hm.notDone')) : (total === 0 ? t('hm.none') : t('hm.count', { d: done, t: total }));
    detail.textContent = `${fmtDayLong(ui.heatmapSel)} — ${result}`;
    detail.style.cssText = 'color:var(--text);font-weight:500';
  } else {
    detail.textContent = t('habits.hint');
    detail.style.cssText = '';
  }

  const dateSet = new Set();
  (habit ? [habit] : db.habits.filter((h) => !isTask(h))).forEach((h) => h.completedDates.forEach((x) => dateSet.add(x)));
  const stat = (value, label) => `<div class="mini-stat"><b>${value}</b><span>${label}</span></div>`;
  $('heatmapStats').innerHTML =
    stat(`${computeStreak([...dateSet])}${t('unit.day')}`, t('hm.streak')) +
    stat(`${bestStreakOf(dateSet)}${t('unit.day')}`, t('hm.best')) +
    stat(activeDays, t('hm.active'));
}

/* ---------- Bilan ---------- */
function renderDashboard() {
  const today = getTodayISO();
  const active = db.habits.filter(activeToday);
  const total = active.length;
  const completed = active.filter(habitDone).length;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

  $('progressTitle').textContent = t('home.done', { n: percent });
  $('progressPercentageText').textContent = `${percent}%`;
  $('progressSubtitle').textContent = total === 0 ? t('home.none') : t('home.sub', { done: completed, total });
  $('progressCircleRing').setAttribute('stroke-dasharray', `${percent}, 100`);
  $('progressBarFill').style.width = `${percent}%`;

  const hour = new Date().getHours();
  const greeting = hour >= 5 && hour < 12 ? t('greet.morning') : hour >= 12 && hour < 18 ? t('greet.afternoon') : t('greet.evening');
  $('greetingMessage').textContent = db.name ? `${greeting}, ${db.name}` : greeting;

  const monthStr = today.substring(0, 7);
  const expenses = budgetExpenses();
  const spentToday = sum(expenses.filter((e) => e.date === today));
  const spentMonth = sum(expenses.filter((e) => e.date.startsWith(monthStr)));
  const remaining = db.monthlyBudget - spentMonth;
  const savedMonth = savingsChange(db.expenses.filter((e) => e.date.startsWith(monthStr)));

  $('dashboardSpentToday').textContent = formatCurrency(spentToday);
  $('dashboardSpentMonth').textContent = formatCurrency(spentMonth);
  $('dashboardSavingsMonth').textContent = formatCurrency(savedMonth);
  $('dashboardSavingsTotal').textContent = formatCurrency(savingsBalance());
  const rem = $('dashboardBudgetRemaining');
  rem.textContent = `${remaining < 0 ? '−' : ''}${formatCurrency(Math.abs(remaining))}`;

  const goalWrap = $('dashboardGoalWrap');
  if (db.savingsGoal > 0) {
    const gp = Math.max(0, Math.min(100, Math.round((savedMonth / db.savingsGoal) * 100)));
    goalWrap.classList.remove('hidden');
    $('dashboardGoalText').textContent = `${formatCurrency(savedMonth)} / ${formatCurrency(db.savingsGoal)} • ${gp}%`;
    $('dashboardGoalBar').style.width = `${gp}%`;
  } else goalWrap.classList.add('hidden');

  const note = $('dashboardDailyNote');
  if (db.dailyLimit > 0) {
    const over = spentToday > db.dailyLimit;
    note.textContent = over ? t('home.limitOver') : t('home.limit', { amount: formatCurrency(db.dailyLimit) });
    note.style.cssText = over ? 'color:var(--text);font-weight:700' : '';
  } else note.textContent = '';

  $('dashboardHabitsList').innerHTML = active.length
    ? active.slice(0, 5).map((h, i) => habitRow(h, i, false)).join('')
    : `<div class="empty">${t('home.noRituals')}</div>`;

  const plans = plansOf(today);
  $('dashboardPlanList').innerHTML = plans.length
    ? plans.slice(0, 4).map((p, i) => planRow(p, i, false)).join('') + (plans.length > 4 ? `<button class="link-btn" data-act="tab" data-id="plan" style="align-self:flex-start">${t('home.more', { n: plans.length - 4 })}</button>` : '')
    : `<div class="empty">${t('home.noAgenda')} <button class="link-btn" data-act="plan-new" style="display:inline-flex;padding:0 4px;text-decoration:underline">${t('home.planIt')}</button></div>`;
}

function renderAll() {
  document.querySelectorAll('.cur-symbol').forEach((el) => { el.textContent = CURRENCIES[db.currency] || 'G'; });
  renderDashboard();
  renderHabitsList();
  renderHeatmap();
  renderPlan();
  renderExpensesList();
  renderNotes();
  renderMood();
  safeCreateIcons();
}

/* ---------- Actions (délégation d'événements : pas d'onclick inline avec des ids) ---------- */
const ACTIONS = {
  tab: (id) => switchTab(id),
  theme: (id, el) => { toggleTheme(el); },
  install: () => triggerPwaInstall(),
  lang: (id) => changeLanguage(id),
  'open-modal': (id) => { renderSettings(); openModal(id); },
  'close-modal': (id) => closeModal(id),
  'new-habit': () => openHabitModal(),
  'edit-habit': (id) => openHabitModal(id),
  'delete-habit': (id) => deleteWithUndo('habits', id, t('habit.deleted')),
  'toggle-habit': (id) => toggleHabit(id),
  'habit-filter': (id) => setHabitFilter(id),
  'hm-day': (id) => { ui.heatmapSel = id; renderHeatmap(); },
  'plan-new': () => openPlanModal(),
  'plan-edit': (id) => openPlanModal(id),
  'plan-delete': (id) => deleteWithUndo('plans', id, t('plan.deleted')),
  'plan-toggle': (id) => togglePlan(id),
  'plan-day': (id) => setPlanDate(id),
  'plan-today': () => setPlanDate(getTodayISO()),
  'cal-prev': () => { ui.calMonth = shiftMonth(ui.calMonth, -1); renderPlan(); safeCreateIcons(); },
  'cal-next': () => { ui.calMonth = shiftMonth(ui.calMonth, 1); renderPlan(); safeCreateIcons(); },
  'rem-done': (id, el) => {
    const p = db.plans.find((x) => x.id === id);
    if (p) { p.done = true; void syncPlanReminder(p); saveDb(); renderAll(); }
    const row = el.closest('.reminder-item');
    if (row) row.remove();
    if (!$('reminderList').children.length) closeModal('reminderModal');
  },
  'new-expense': () => openExpenseModal(),
  'edit-expense': (id) => openExpenseModal(id),
  'delete-expense': (id) => deleteExpense(id),
  'debt-new': () => openDebtModal(),
  'debt-edit': (id) => openDebtModal(id),
  'debt-delete': (id) => deleteWithUndo('debts', id, t('debt.deleted')),
  'debt-pay': (id) => openDebtPayment(id),
  'debt-pdf': (id) => openDebtPdf(id),
  'debt-pdf-retry': () => openDebtPdf(debtPdfId),
  'debt-pdf-share': () => shareDebtPdf(),
  'debt-pdf-download': () => downloadDebtPdf(),
  'debt-payment-delete': (id, el) => deleteDebtPayment(id, el.dataset.paymentId),
  'debt-photo': () => { ui.photoTarget = 'debt'; $('photoInput').click(); },
  'debt-photo-remove': () => { debtPhoto = ''; renderDebtPhoto(); },
  kind: (id) => setExpenseKind(id),
  source: (id) => setExpenseSource(id),
  'icon-color': (id, el) => chooseIconColor(id, el),
  'expense-filter': (id) => setExpenseFilter(id),
  'month-prev': () => changeViewMonth(-1),
  'month-next': () => changeViewMonth(1),
  'set-month': (id) => { ui.viewMonth = id; renderExpensesList(); safeCreateIcons(); },
  'open-goals': () => {
    $('goalSavingsInput').value = db.savingsGoal || '';
    $('goalDailyInput').value = db.dailyLimit || '';
    openModal('goalsModal');
  },
  'save-goals': () => saveGoals(),
  'save-budget': () => saveMonthlyBudget(),
  'save-name': () => saveNameFromSettings(),
  'confirm-cancel': () => settleConfirmation(false),
  'confirm-accept': () => settleConfirmation(true),
  quick: () => openModal('quickModal'),
  'quick-habit': () => { closeModal('quickModal'); openHabitModal(); },
  'quick-plan': () => { closeModal('quickModal'); openPlanModal(); },
  'quick-expense': () => { closeModal('quickModal'); openExpenseModal(); },
  'quick-note': () => { closeModal('quickModal'); openNote(); },
  'note-new': () => openNote(),
  'note-open': (id) => openNote(id),
  'note-back': () => closeNoteEditor(),
  'note-pin': () => toggleNotePin(),
  'note-delete': () => deleteCurrentNote(),
  'note-icon-toggle': () => $('noteIconWrap').classList.toggle('hidden'),
  'note-photo': () => { ui.photoTarget = 'note'; $('photoInput').click(); },
  'note-photo-remove': () => { const n = currentNote(); if (n) { n.image = ''; n.updated = Date.now(); saveNoteNow(); renderNotePhoto(); } },
  'mood-pick': (id) => pickMood(Number(id)),
  'mood-photo': () => { ui.photoTarget = 'mood'; $('photoInput').click(); },
  'mood-photo-remove': () => { ui.moodPhoto = ''; renderMood(); safeCreateIcons(); },
  'mood-save': () => saveMoodNote(),
  'mood-view': () => { if (ui.moodSavedNoteId) openNote(ui.moodSavedNoteId); },
  'pick-color': (id) => setPlanColor(id),
  'notif-enable': () => enablePushNotifications(),
  'notif-dismiss': () => closeModal('pushPromptModal'),
  pdf: () => generateReport($('reportRange').value),
  json: () => exportDataJSON(),
  reset: () => resetData(),
  'pick-icon': (id, el) => {
    const picker = el.closest('.icon-picker');
    setPickerIcon(picker.dataset.input, id, true);
    if (picker.dataset.input === 'noteIconInput') {
      const n = ensureNote();
      n.icon = id;
      n.updated = Date.now();
      saveNoteNow();
      renderNoteHeader();
    }
  }
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const fn = ACTIONS[el.dataset.act];
  if (fn) fn(el.dataset.id, el, e);
});

/* ---------- PWA ---------- */
let deferredPrompt = null;
let pwaGuidePending = false;
function maybeShowPwaGuide() {
  if (window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true) return;
  try {
    if (localStorage.getItem(PWA_GUIDE_KEY) === '1') return;
  } catch (error) {
    console.error('Unable to read PWA installation guide status.', error);
  }
  if (document.querySelector('.modal.open')) {
    pwaGuidePending = true;
    return;
  }
  pwaGuidePending = false;
  openModal('pwaGuideModal');
  $('pwaGuideDone').focus({ preventScroll: true });
}
modalCloseHooks.pwaGuideModal = () => {
  pwaGuidePending = false;
  try {
    localStorage.setItem(PWA_GUIDE_KEY, '1');
  } catch (error) {
    console.error('Unable to save PWA installation guide status.', error);
  }
};
modalCloseHooks.pushPromptModal = () => {
  pushPromptPending = false;
  try { localStorage.setItem(PUSH_PROMPT_SEEN_KEY, '1'); }
  catch (error) { console.error('Unable to save notification prompt status.', error); }
};
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredPrompt = e;
  $('pwaInstallBtn').classList.remove('hidden');
});
function triggerPwaInstall() {
  if (!deferredPrompt) return;
  deferredPrompt.prompt();
  deferredPrompt.userChoice.then(() => { deferredPrompt = null; $('pwaInstallBtn').classList.add('hidden'); });
}
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((err) => console.error('Erreur SW:', err));
  });
}

/* ---------- Démarrage ---------- */
function resetUi() {
  const today = getTodayISO();
  ui.today = today;
  ui.viewMonth = today.substring(0, 7);
  ui.planDate = today;
  ui.calMonth = today.substring(0, 7);
  ui.heatmapHabit = 'all';
  ui.heatmapSel = null;
  ui.noteId = null;
}

function initHeaderDate() {
  $('currentDateDisplay').textContent = formatLongDate(new Date());
}

// Si l'appli reste ouverte après minuit, on passe automatiquement au nouveau jour.
function checkDayRollover() {
  const today = getTodayISO();
  if (today === ui.today) return;
  const wasToday = ui.planDate === ui.today;
  const wasCurrentMonth = ui.viewMonth === (ui.today || '').substring(0, 7);
  ui.today = today;
  if (wasToday) { ui.planDate = today; ui.calMonth = today.substring(0, 7); }
  if (wasCurrentMonth) ui.viewMonth = today.substring(0, 7);
  initHeaderDate();
  renderAll();
}

function init() {
  loadDb();
  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
  followSystemTheme(systemTheme);
  if (systemTheme.addEventListener) systemTheme.addEventListener('change', followSystemTheme);
  else if (systemTheme.addListener) systemTheme.addListener(followSystemTheme);
  resetUi();
  applyI18n();
  buildIconPickers();
  buildIconColorSwatches();
  buildSwatches();
  renderSettings();
  initHeaderDate();

  $('photoInput').addEventListener('change', onPhotoChosen);
  $('habitForm').addEventListener('submit', handleHabitSubmit);
  $('expenseForm').addEventListener('submit', handleExpenseSubmit);
  $('debtForm').addEventListener('submit', handleDebtSubmit);
  $('debtPaymentForm').addEventListener('submit', handleDebtPayment);
  $('planForm').addEventListener('submit', handlePlanSubmit);
  $('quickPlanForm').addEventListener('submit', handleQuickPlan);
  $('planAllDayInput').addEventListener('change', syncPlanAllDay);
  $('noteTitleInput').addEventListener('input', handleNoteInput);
  $('noteBodyInput').addEventListener('input', handleNoteInput);
  $('noteTitleInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('noteBodyInput').focus(); } });
  $('noteSearch').addEventListener('input', (e) => { ui.noteQuery = e.target.value; renderNotes(); safeCreateIcons(); });
  $('importFileInput').addEventListener('change', importDataJSON);
  $('currencySettingInput').addEventListener('change', saveCurrency);
  $('heatmapHabitSelect').addEventListener('change', (e) => { ui.heatmapHabit = e.target.value; ui.heatmapSel = null; renderHeatmap(); });
  $('habitCategoryInput').addEventListener('change', (e) => {
    if ($('habitIconInput').dataset.touched !== '1') setPickerIcon('habitIconInput', CAT_ICON[e.target.value], false);
  });
  $('expenseCategoryInput').addEventListener('change', (e) => {
    if ($('expenseIconInput').dataset.touched !== '1' && !isSavingKind()) setPickerIcon('expenseIconInput', CAT_ICON[e.target.value], false);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) saveNoteNow(); else { checkDayRollover(); checkReminders(); }
  });
  window.addEventListener('pagehide', saveNoteNow);
  setInterval(() => { checkDayRollover(); checkReminders(); }, 15000);

  renderAll();
  switchTab('bilan');
  positionTabIndicator(true);
  window.addEventListener('resize', () => positionTabIndicator(true));
  window.addEventListener('orientationchange', () => positionTabIndicator(true));
  void initializePushNotifications();
  runSplash();
}

// Écran d'accueil : on attend la police (max 1,2 s) puis on le retire en fondu.
function runSplash() {
  const splash = $('splash');
  if (!splash) { checkReminders(); maybeShowPwaGuide(); maybeShowPushPrompt(); return; }
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const minShow = reduced ? 500 : 2100;
  const fonts = document.fonts && document.fonts.load ? Promise.race([document.fonts.load('800 26px Montserrat'), new Promise((r) => setTimeout(r, 1200))]) : Promise.resolve();
  document.body.style.overflow = 'hidden';
  Promise.all([fonts, new Promise((r) => setTimeout(r, minShow))]).then(() => {
    splash.classList.add('out');
    document.body.style.overflow = '';
    setTimeout(() => { splash.remove(); checkReminders(); maybeShowPwaGuide(); maybeShowPushPrompt(); }, 800);
  });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
