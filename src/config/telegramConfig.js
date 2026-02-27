require('dotenv').config();

const TELEGRAM_API_ID = process.env.TELEGRAM_API_ID
  ? Number(process.env.TELEGRAM_API_ID)
  : undefined;

const TELEGRAM_API_HASH = process.env.TELEGRAM_API_HASH;

const TELEGRAM_SESSION_FILE = process.env.TELEGRAM_SESSION_FILE || 'session.txt';

function validateConfig() {
  if (!TELEGRAM_API_ID || Number.isNaN(TELEGRAM_API_ID)) {
    throw new Error('TELEGRAM_API_ID is not set or invalid');
  }
  if (!TELEGRAM_API_HASH) {
    throw new Error('TELEGRAM_API_HASH is not set');
  }
}

module.exports = {
  TELEGRAM_API_ID,
  TELEGRAM_API_HASH,
  TELEGRAM_SESSION_FILE,
  validateConfig,
};