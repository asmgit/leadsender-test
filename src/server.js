const express = require('express');
const morgan = require('morgan');
const authRoutes = require('./routes/authRoutes');
const messageRoutes = require('./routes/messageRoutes');
const { initTelegramClient } = require('./telegram/telegramClient');

const app = express();

app.use(express.json());
app.use(morgan('dev'));

// Serve static test page
app.use(express.static('public'));

app.use('/auth', authRoutes);
app.use('/messages', messageRoutes);

app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ success: false, error: 'INTERNAL_SERVER_ERROR' });
});

const PORT = process.env.PORT || 3000;

async function start() {
  try {
    await initTelegramClient();

    app.listen(PORT, () => {
      console.log(`HTTP server listening on http://localhost:${PORT}`);
      console.log(`Test page http://localhost:${PORT}/test.html`);
    });
  } catch (err) {
    console.error('Failed to initialize Telegram client:', err);
    process.exit(1);
  }
}

start();