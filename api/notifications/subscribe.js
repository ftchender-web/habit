'use strict';

const {
  allowedPushEndpoint,
  assertSameOrigin,
  enforceRateLimit,
  redisCommand,
  subscriptionKey,
  validInstallationId
} = require('../../lib/notifications');

module.exports = async function handler(req, res) {
  if (!['PUT', 'DELETE'].includes(req.method)) return res.status(405).json({ error: 'Method not allowed.' });
  try {
    assertSameOrigin(req);
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const installationId = body.installationId;
    if (!validInstallationId(installationId)) return res.status(400).json({ error: 'Invalid installation ID.' });
    await enforceRateLimit(req, installationId);

    if (req.method === 'DELETE') {
      await redisCommand('DEL', subscriptionKey(installationId));
      return res.status(200).json({ subscribed: false });
    }

    const subscription = body.subscription;
    if (!subscription || !allowedPushEndpoint(subscription.endpoint) ||
        typeof subscription.keys?.p256dh !== 'string' || typeof subscription.keys?.auth !== 'string' ||
        subscription.keys.p256dh.length > 200 || subscription.keys.auth.length > 100) {
      return res.status(400).json({ error: 'Invalid push subscription.' });
    }

    await redisCommand(
      'SET',
      subscriptionKey(installationId),
      JSON.stringify({
        endpoint: subscription.endpoint,
        expirationTime: subscription.expirationTime || null,
        keys: { p256dh: subscription.keys.p256dh, auth: subscription.keys.auth }
      }),
      'EX',
      365 * 24 * 60 * 60
    );
    return res.status(200).json({ subscribed: true });
  } catch (error) {
    if (error.statusCode) return res.status(error.statusCode).json({ error: error.message });
    console.error('Unable to save push subscription:', error);
    return res.status(503).json({ error: 'Could not save this device for notifications.' });
  }
};
