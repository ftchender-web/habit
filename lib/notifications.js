'use strict';

const crypto = require('node:crypto');
const { Client, Receiver } = require('@upstash/qstash');
const webpush = require('web-push');

const PREFIX = 'space:push:v1';
const REMINDER_MAX_AGE_SECONDS = 400 * 24 * 60 * 60;
const MAX_QSTASH_DELAY_SECONDS = 6 * 24 * 60 * 60;
const PUSH_HOSTS = [
  'fcm.googleapis.com',
  'push.services.mozilla.com',
  'web.push.apple.com',
  'notify.windows.com'
];

function redisConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !token) throw new Error('Missing Upstash Redis integration environment variables.');
  return { url: url.replace(/\/+$/, ''), token };
}

async function redisCommand(...command) {
  const { url, token } = redisConfig();
  const response = await fetch(url, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify(command)
  });
  if (!response.ok) throw new Error(`Upstash Redis returned HTTP ${response.status}.`);
  const data = await response.json();
  if (data.error) throw new Error(`Upstash Redis command failed: ${data.error}`);
  return data.result;
}

function qstashClient() {
  if (!process.env.QSTASH_TOKEN) throw new Error('Missing QStash integration token.');
  return new Client({ token: process.env.QSTASH_TOKEN, enableTelemetry: false });
}

function publicBaseUrl() {
  const value = process.env.APP_BASE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  if (!value) throw new Error('Vercel public URL is not available.');
  const url = new URL(value.includes('://') ? value : `https://${value}`);
  if (url.protocol !== 'https:') throw new Error('Push notifications require an HTTPS deployment URL.');
  return url.origin;
}

function missingConfiguration() {
  const missing = [];
  if (!(process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL)) missing.push('Upstash Redis URL');
  if (!(process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN)) missing.push('Upstash Redis token');
  if (!process.env.QSTASH_TOKEN) missing.push('QStash token');
  if (!process.env.QSTASH_CURRENT_SIGNING_KEY) missing.push('QStash current signing key');
  if (!process.env.QSTASH_NEXT_SIGNING_KEY) missing.push('QStash next signing key');
  if (!process.env.APP_BASE_URL && !process.env.VERCEL_PROJECT_PRODUCTION_URL && !process.env.VERCEL_URL) missing.push('Vercel deployment URL');
  return missing;
}

async function getVapidKeys() {
  const key = `${PREFIX}:vapid`;
  const stored = await redisCommand('GET', key);
  if (stored) return JSON.parse(stored);

  const generated = webpush.generateVAPIDKeys();
  const result = await redisCommand('SET', key, JSON.stringify(generated), 'NX');
  if (result === 'OK') return generated;
  const winner = await redisCommand('GET', key);
  if (!winner) throw new Error('Unable to initialize the Web Push keys.');
  return JSON.parse(winner);
}

function validInstallationId(value) {
  return typeof value === 'string' && /^[a-f0-9-]{36}$/i.test(value);
}

function validReminderId(value) {
  return typeof value === 'string' && /^[A-Za-z0-9_-]{1,60}$/.test(value);
}

function allowedPushEndpoint(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && PUSH_HOSTS.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`));
  } catch {
    return false;
  }
}

function assertSameOrigin(req) {
  const origin = req.headers.origin;
  if (!origin) return;
  const host = req.headers.host;
  if (!host || new URL(origin).host !== host) {
    const error = new Error('Cross-origin notification requests are not allowed.');
    error.statusCode = 403;
    throw error;
  }
}

async function enforceRateLimit(req, installationId) {
  const minute = Math.floor(Date.now() / 60_000);
  const counters = [`${PREFIX}:rate:install:${installationId}:${minute}`];
  const address = req.headers['x-real-ip'] || String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  if (address) {
    const hashedAddress = crypto.createHash('sha256').update(address).digest('hex').slice(0, 24);
    counters.push(`${PREFIX}:rate:ip:${hashedAddress}:${minute}`);
  }
  for (const key of counters) {
    const count = await redisCommand('INCR', key);
    if (count === 1) await redisCommand('EXPIRE', key, 120);
    if (count > 40) {
      const error = new Error('Too many notification requests. Please try again in a minute.');
      error.statusCode = 429;
      throw error;
    }
  }
}

function reminderKey(installationId, reminderId) {
  return `${PREFIX}:reminder:${installationId}:${reminderId}`;
}

function subscriptionKey(installationId) {
  return `${PREFIX}:subscription:${installationId}`;
}

function scheduleTime(fireAt, now = Math.floor(Date.now() / 1000)) {
  return Math.min(fireAt, now + MAX_QSTASH_DELAY_SECONDS);
}

async function publishReminder(installationId, reminderId, version, fireAt) {
  const baseUrl = publicBaseUrl();
  const now = Math.floor(Date.now() / 1000);
  await qstashClient().publishJSON({
    url: `${baseUrl}/api/notifications/deliver`,
    body: { installationId, reminderId, version },
    notBefore: scheduleTime(fireAt, now),
    retries: 5
  });
}

async function readRawBody(req, maxBytes = 32 * 1024) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > maxBytes) {
      const error = new Error('Request body is too large.');
      error.statusCode = 413;
      throw error;
    }
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

function verifyQstashRequest(req, body) {
  const signature = req.headers['upstash-signature'];
  if (!signature) {
    const error = new Error('Missing QStash signature.');
    error.statusCode = 401;
    throw error;
  }
  if (!process.env.QSTASH_CURRENT_SIGNING_KEY || !process.env.QSTASH_NEXT_SIGNING_KEY) {
    throw new Error('Missing QStash signing keys.');
  }
  const receiver = new Receiver({
    currentSigningKey: process.env.QSTASH_CURRENT_SIGNING_KEY,
    nextSigningKey: process.env.QSTASH_NEXT_SIGNING_KEY,
    devMode: false
  });
  return receiver.verify({
    signature,
    body,
    url: `${publicBaseUrl()}/api/notifications/deliver`
  });
}

module.exports = {
  PREFIX,
  REMINDER_MAX_AGE_SECONDS,
  allowedPushEndpoint,
  assertSameOrigin,
  enforceRateLimit,
  getVapidKeys,
  missingConfiguration,
  publicBaseUrl,
  publishReminder,
  qstashClient,
  readRawBody,
  redisCommand,
  reminderKey,
  scheduleTime,
  subscriptionKey,
  validInstallationId,
  validReminderId,
  verifyQstashRequest
};
