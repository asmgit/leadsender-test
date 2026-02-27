const { sendMessageByPhone, sendMessageByUsername } = require('../services/messageService');

async function sendMessage(req, res, next) {
  try {
    const { phone, username, message } = req.body || {};

    if (!phone && !username) {
      return res.status(400).json({
        success: false,
        error: 'TARGET_REQUIRED',
      });
    }

    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({
        success: false,
        error: 'INVALID_MESSAGE',
      });
    }

    let result;
    if (phone) {
      result = await sendMessageByPhone(phone, message);
    } else {
      result = await sendMessageByUsername(username, message);
    }

    return res.json({
      success: true,
      sentTo: result.sentTo,
    });
  } catch (err) {
    const code = err && err.code ? err.code : 'TELEGRAM_API_ERROR';

    if (code === 'UNAUTHORIZED') {
      return res.status(401).json({ success: false, error: 'UNAUTHORIZED' });
    }
    if (code === 'INVALID_PHONE') {
      return res.status(400).json({ success: false, error: 'INVALID_PHONE' });
    }
    if (code === 'USER_NOT_FOUND') {
      return res.status(404).json({ success: false, error: 'USER_NOT_FOUND' });
    }
    if (code === 'INVALID_USERNAME') {
      return res.status(400).json({ success: false, error: 'INVALID_USERNAME' });
    }
    if (code === 'FLOOD_WAIT') {
      return res.status(429).json({ success: false, error: 'FLOOD_WAIT' });
    }

    console.error('Unexpected message send error:', err);
    return res.status(500).json({ success: false, error: 'TELEGRAM_API_ERROR' });
  }
}

module.exports = {
  sendMessage,
};