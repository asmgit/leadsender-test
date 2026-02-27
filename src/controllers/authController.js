const { isAuthorized } = require('../telegram/telegramClient');

async function getAuthStatus(req, res, next) {
  try {
    const authorized = await isAuthorized();
    res.json({ authorized });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getAuthStatus,
};