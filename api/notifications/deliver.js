'use strict';

const webpush = require('web-push');
const {
  getVapidKeys,
  publishReminder,
  readRawBody,
  redisCommand,
  reminderKey,
  subscriptionKey,
  verifyQstashRequest,
  validInstallationId,
  validReminderId
} = require('../../lib/notifications');

async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).end();
  let lockKey;
  try {
    const rawBody = await readRawBody(req);
    await verifyQstashRequest(req, rawBody);
    const message = JSON.parse(rawBody);
    const { installationId, reminderId, version } = message;
    if (!validInstallationId(installationId) || !validReminderId(reminderId) ||
        typeof version !== 'string' || !/^[a-f0-9-]{36}$/i.test(version)) {
      return res.status(400).end();
    }

    const key = reminderKey(installationId, reminderId);
    const stored = await redisCommand('GET', key);
    if (!stored) return res.status(200).end();
    const reminder = JSON.parse(stored);
    if (reminder.version !== version) return res.status(200).end();

    const fireAtSeconds = Math.floor(reminder.fireAt / 1000);
    const now = Math.floor(Date.now() / 1000);
    if (fireAtSeconds > now + 30) {
      await publishReminder(installationId, reminderId, version, fireAtSeconds);
      return res.status(200).end();
    }

    const subscriptionValue = await redisCommand('GET', subscriptionKey(installationId));
    if (!subscriptionValue) {
      await redisCommand('DEL', key);
      return res.status(200).end();
    }

    const deliveredKey = `${key}:delivered:${version}`;
    if (await redisCommand('GET', deliveredKey)) return res.status(200).end();
    lockKey = `${key}:sending:${version}`;
    const lock = await redisCommand('SET', lockKey, '1', 'EX', 180, 'NX');
    if (lock !== 'OK') return res.status(503).json({ error: 'Notification delivery is already in progress.' });

    const vapid = await getVapidKeys();
    webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:notifications@space.app', vapid.publicKey, vapid.privateKey);
    const payload = JSON.stringify({
      title: reminder.title,
      body: reminder.body,
      tag: `space-${reminderId}`,
      url: '/'
    });

    try {
      await webpush.sendNotification(JSON.parse(subscriptionValue), payload, { TTL: 24 * 60 * 60 });
    } catch (error) {
      if (error.statusCode === 404 || error.statusCode === 410) {
        await redisCommand('DEL', subscriptionKey(installationId), key, lockKey);
        return res.status(200).end();
      }
      throw error;
    }

    await redisCommand('SET', deliveredKey, '1', 'EX', 30 * 24 * 60 * 60);
    await redisCommand('DEL', key, lockKey);
    return res.status(200).end();
  } catch (error) {
    if (lockKey) {
      try { await redisCommand('DEL', lockKey); } catch (cleanupError) { console.error('Unable to release notification delivery lock:', cleanupError); }
    }
    if (error.name === 'SignatureError' || error.statusCode === 401) return res.status(401).end();
    console.error('Unable to deliver push reminder:', error);
    return res.status(500).json({ error: 'Notification delivery failed.' });
  }
}

module.exports = handler;
module.exports.config = { api: { bodyParser: false } };
