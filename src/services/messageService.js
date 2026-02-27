const { sendMessageToPhone, sendMessageToUsername } = require('../telegram/telegramClient');

async function sendMessageByPhone(phone, message) {
  if (!message || typeof message !== 'string' || !message.trim()) {
    const error = new Error('INVALID_MESSAGE');
    error.code = 'INVALID_MESSAGE';
    throw error;
  }

  return sendMessageToPhone(phone, message.trim());
}

async function sendMessageByUsername(username, message) {
  if (!message || typeof message !== 'string' || !message.trim()) {
    const error = new Error('INVALID_MESSAGE');
    error.code = 'INVALID_MESSAGE';
    throw error;
  }

  return sendMessageToUsername(username, message.trim());
}

module.exports = {
  sendMessageByPhone,
  sendMessageByUsername,
};