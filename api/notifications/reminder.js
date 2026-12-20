'use strict';

const crypto = require('node:crypto');
const {
  REMINDER_MAX_AGE_SECONDS,
  assertSameOrigin,
  enforceRateLimit,
  publishReminder,
  redisCommand,
  reminderKey,
  validInstallationId,
  validReminderId
} = require('../../lib/notifications');

const MAX_REMINDER_AGE_MS = 365 * 24 * 60 * 60 * 1000;

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' });
  try {
    assertSameOrigin(req);
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const { installationId, action, reminder } = body;
    if (!validInstallationId(installationId) || !['upsert', 'cancel'].includes(action)) {
      return res.status(400).json({ error: 'Invalid reminder request.' });
    }
    const reminderId = action === 'cancel' ? body.reminderId : reminder?.id;
    if (!validReminderId(reminderId)) return res.status(400).json({ error: 'Invalid reminder ID.' });
    await enforceRateLimit(req, installationId);

    const key = reminderKey(installationId, reminderId);
    if (action === 'cancel') {
      await redisCommand('DEL', key);
      return res.status(200).json({ scheduled: false });
    }

    const now = Date.now();
    const fireAt = Number(reminder.fireAt);
    if (typeof reminder.title !== 'string' || !reminder.title.trim() || reminder.title.length > 120 ||
        typeof reminder.body !== 'string' || reminder.body.length > 240 ||
        !Number.isSafeInteger(fireAt) || fireAt <= now || fireAt - now > MAX_REMINDER_AGE_MS) {
      return res.status(400).json({ error: 'Reminder details are invalid or too far in the future.' });
    }

    const value = {
      installationId,
      reminderId,
      title: reminder.title.trim(),
      body: reminder.body,
      fireAt,
      version: crypto.randomUUID()
    };
    const previous = await redisCommand('GET', key);
    if (previous) {
      const current = JSON.parse(previous);
      if (current.fireAt === value.fireAt && current.title === value.title && current.body === value.body) {
        return res.status(200).json({ scheduled: true, unchanged: true });
      }
    }

    await redisCommand('SET', key, JSON.stringify(value), 'EX', REMINDER_MAX_AGE_SECONDS);
    try {
      await publishReminder(installationId, reminderId, value.version, Math.floor(fireAt / 1000));
    } catch (error) {
      if (previous) await redisCommand('SET', key, previous, 'EX', REMINDER_MAX_AGE_SECONDS);
      else await redisCommand('DEL', key);
      throw error;
    }
    return res.status(200).json({ scheduled: true });
  } catch (error) {
    if (error.statusCode) return res.status(error.statusCode).json({ error: error.message });
    console.error('Unable to schedule push reminder:', error);
    return res.status(503).json({ error: 'Could not schedule this reminder.' });
  }
};
