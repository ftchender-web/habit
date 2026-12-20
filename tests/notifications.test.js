'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const test = require('node:test');
const notifications = require('../lib/notifications');
const configHandler = require('../api/notifications/config');
const deliverHandler = require('../api/notifications/deliver');

test('QStash reminders are scheduled no more than six days ahead', () => {
  const now = 1_700_000_000;
  assert.equal(notifications.scheduleTime(now + 20 * 86400, now), now + 6 * 86400);
  assert.equal(notifications.scheduleTime(now + 60, now), now + 60);
});

test('push identifiers and endpoints are validated', () => {
  assert.equal(notifications.validInstallationId('123e4567-e89b-12d3-a456-426614174000'), true);
  assert.equal(notifications.validInstallationId('bad-id'), false);
  assert.equal(notifications.validReminderId('p_abc123'), true);
  assert.equal(notifications.validReminderId('../private'), false);
  assert.equal(notifications.allowedPushEndpoint('https://fcm.googleapis.com/push/id'), true);
  assert.equal(notifications.allowedPushEndpoint('https://fcm.googleapis.com.attacker.test/push/id'), false);
});

test('QStash delivery disables Vercel body parsing for signature verification', () => {
  assert.equal(deliverHandler.config.api.bodyParser, false);
});

test('push configuration responses are not cached when integrations are missing', async () => {
  const keys = [
    'UPSTASH_REDIS_REST_URL', 'UPSTASH_REDIS_REST_TOKEN', 'KV_REST_API_URL', 'KV_REST_API_TOKEN',
    'QSTASH_TOKEN', 'QSTASH_CURRENT_SIGNING_KEY', 'QSTASH_NEXT_SIGNING_KEY',
    'APP_BASE_URL', 'VERCEL_PROJECT_PRODUCTION_URL', 'VERCEL_URL'
  ];
  const previous = new Map(keys.map((key) => [key, process.env[key]]));
  for (const key of keys) delete process.env[key];
  try {
    const response = {
      headers: {},
      setHeader(name, value) { this.headers[name] = value; },
      status(code) { this.statusCode = code; return this; },
      json(body) { this.body = body; return this; }
    };
    await configHandler({ method: 'GET' }, response);
    assert.equal(response.headers['Cache-Control'], 'no-store, max-age=0');
    assert.equal(response.body.enabled, false);
  } finally {
    for (const [key, value] of previous) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
});

test('the service worker displays push payloads and keeps notification clicks same-origin', async () => {
  const handlers = new Map();
  let shownNotification;
  const self = {
    addEventListener: (name, handler) => handlers.set(name, handler),
    location: { origin: 'https://space.example' },
    registration: {
      showNotification: async (title, options) => { shownNotification = { title, options }; }
    }
  };
  const source = fs.readFileSync(require.resolve('../sw.js'), 'utf8');
  vm.runInNewContext(source, { self, URL });

  let completion;
  handlers.get('push')({
    data: { json: () => ({ title: 'Meeting', body: 'At 10:00', tag: 'space-p_1', url: 'https://attacker.example/' }) },
    waitUntil: (promise) => { completion = promise; }
  });
  await completion;
  assert.equal(shownNotification.title, 'Meeting');
  assert.equal(shownNotification.options.body, 'At 10:00');
  assert.equal(shownNotification.options.tag, 'space-p_1');
  assert.equal(shownNotification.options.data.url, 'https://space.example');
});
