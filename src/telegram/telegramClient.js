const fs = require('fs').promises;
const path = require('path');
const readline = require('readline');
const { TelegramClient } = require('telegram');
const { StringSession } = require('telegram/sessions');
const { Api } = require('telegram');
const {
  TELEGRAM_API_ID,
  TELEGRAM_API_HASH,
  TELEGRAM_SESSION_FILE,
  validateConfig,
} = require('../config/telegramConfig');

let clientInstance = null;

const sessionFilePath = path.join(process.cwd(), TELEGRAM_SESSION_FILE);

async function readSessionFromFile() {
  try {
    const data = await fs.readFile(sessionFilePath, 'utf8');
    return data.trim();
  } catch (err) {
    if (err.code === 'ENOENT') {
      return '';
    }
    throw err;
  }
}

async function writeSessionToFile(sessionString) {
  await fs.writeFile(sessionFilePath, sessionString, 'utf8');
}

function createReadline() {
  return readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
}

function askQuestion(rl, question) {
  return new Promise((resolve) => {
    rl.question(question, (answer) => resolve(answer.trim()));
  });
}

async function interactiveAuthorize(client) {
  const rl = createReadline();
  try {
    const phoneNumber = await askQuestion(rl, 'Enter your Telegram phone number (e.g. 381677645998): ');

    await client.start({
      phoneNumber: async () => phoneNumber || '381677645998',
      password: async () => await askQuestion(rl, 'Enter your 2FA password (if set, otherwise leave empty): '),
      phoneCode: async () => await askQuestion(rl, 'Enter the code you received: '),
      forceSMS: false,
      
      onError: (err) => {
        console.error('Telegram auth error:', err);
        process.exit(1);
      },
    });

    const sessionString = client.session.save();
    await writeSessionToFile(sessionString);
    console.log(`Telegram session saved to ${sessionFilePath}`);
  } finally {
    rl.close();
  }
}

async function initTelegramClient() {
  if (clientInstance) {
    return clientInstance;
  }

  validateConfig();

  const existingSession = await readSessionFromFile();
  const stringSession = new StringSession(existingSession || '');

  const client = new TelegramClient(stringSession, TELEGRAM_API_ID, TELEGRAM_API_HASH, {
    connectionRetries: 5,
  });

  if (existingSession) {
    await client.connect();
    clientInstance = client;
    console.log('Telegram client connected using existing session.');
    return clientInstance;
  }

  console.log('No session file found. Starting interactive Telegram authorization...');
  await interactiveAuthorize(client);

  clientInstance = client;
  return clientInstance;
}

async function isAuthorized() {
  const client = await initTelegramClient();
  try {
    const me = await client.getMe();
    return Boolean(me);
  } catch (err) {
    return false;
  }
}

function normalizePhone(phone) {
  if (!phone) return null;
  const cleaned = phone.replace(/\s+/g, '');
  const re = /^\+?\d{10,15}$/;
  if (!re.test(cleaned)) {
    return null;
  }
  return cleaned.startsWith('+') ? cleaned : `+${cleaned}`;
}

async function importContactByPhone(phone) {
  const client = await initTelegramClient();

  const normalized = normalizePhone(phone);
  if (!normalized) {
    const error = new Error('INVALID_PHONE');
    error.code = 'INVALID_PHONE';
    throw error;
  }

  try {
    const result = await client.invoke(
      new Api.contacts.ImportContacts({
        contacts: [
          new Api.InputPhoneContact({
            clientId: BigInt(Date.now()),
            phone: normalized,
            firstName: 'Temp',
            lastName: '',
          }),
        ],
      }),
    );

    if (!result || !result.users || result.users.length === 0) {
      const error = new Error('USER_NOT_FOUND');
      error.code = 'USER_NOT_FOUND';
      throw error;
    }

    return { user: result.users[0], phone: normalized };
  } catch (err) {
    throw mapTelegramError(err);
  }
}

async function sendMessageToPhone(phone, message) {
  const client = await initTelegramClient();

  if (!(await isAuthorized())) {
    const error = new Error('UNAUTHORIZED');
    error.code = 'UNAUTHORIZED';
    throw error;
  }

  const { user, phone: normalized } = await importContactByPhone(phone);

  try {
    await client.sendMessage(user, { message });
    return { sentTo: normalized };
  } catch (err) {
    throw mapTelegramError(err);
  }
}

function normalizeUsername(username) {
  if (!username) return null;
  let u = username.trim();
  if (u.startsWith('@')) {
    u = u.slice(1);
  }
  const re = /^[a-zA-Z0-9_]{5,32}$/;
  if (!re.test(u)) {
    return null;
  }
  return u;
}

async function sendMessageToUsername(username, message) {
  const client = await initTelegramClient();

  if (!(await isAuthorized())) {
    const error = new Error('UNAUTHORIZED');
    error.code = 'UNAUTHORIZED';
    throw error;
  }

  const normalized = normalizeUsername(username);
  if (!normalized) {
    const error = new Error('INVALID_USERNAME');
    error.code = 'INVALID_USERNAME';
    throw error;
  }

  try {
    const entity = await client.getEntity(normalized);
    await client.sendMessage(entity, { message });
    return { sentTo: `@${normalized}` };
  } catch (err) {
    throw mapTelegramError(err);
  }
}

function mapTelegramError(err) {
  if (!err) {
    const error = new Error('TELEGRAM_API_ERROR');
    error.code = 'TELEGRAM_API_ERROR';
    return error;
  }

  const msg = String(err.message || err.errorMessage || '').toUpperCase();

  if (msg.includes('FLOOD')) {
    const error = new Error('FLOOD');
    error.code = 'FLOOD';
    return error;
  }

  if (msg.includes('FLOOD_WAIT')) {
    const error = new Error('FLOOD_WAIT');
    error.code = 'FLOOD_WAIT';
    return error;
  }

  if (msg.includes('PHONE_NUMBER_INVALID')) {
    const error = new Error('INVALID_PHONE');
    error.code = 'INVALID_PHONE';
    return error;
  }

  if (msg.includes('USER_NOT_MUTUAL_CONTACT') || msg.includes('USER_ID_INVALID')) {
    const error = new Error('USER_NOT_FOUND');
    error.code = 'USER_NOT_FOUND';
    return error;
  }

  if (msg.includes('USERNAME_INVALID')) {
    const error = new Error('USER_NOT_FOUND');
    error.code = 'USER_NOT_FOUND';
    return error;
  }

  if (err.code === 'INVALID_PHONE') {
    return err;
  }

  if (err.code === 'INVALID_USERNAME') {
    return err;
  }

  const generic = new Error('TELEGRAM_API_ERROR');
  generic.code = 'TELEGRAM_API_ERROR';
  return generic;
}

module.exports = {
  initTelegramClient,
  isAuthorized,
  sendMessageToPhone,
  sendMessageToUsername,
};