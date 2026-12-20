'use strict';

const { getVapidKeys, missingConfiguration } = require('../../lib/notifications');

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed.' });
  const missing = missingConfiguration();
  if (missing.length) return res.status(200).json({ enabled: false, missing });

  try {
    const keys = await getVapidKeys();
    return res.status(200).json({ enabled: true, publicKey: keys.publicKey });
  } catch (error) {
    console.error('Unable to initialize push notifications:', error);
    return res.status(503).json({ enabled: false, error: 'Push notifications are temporarily unavailable.' });
  }
};
