/**
 * Telegram Webhook Routes (Opsional - Mode Produksi HTTPS)
 * Secara default aplikasi Chatbot Akademika menggunakan mode Long Polling
 * untuk lingkungan lokal. Route ini disiapkan jika suatu saat ingin beralih ke mode Webhook.
 */

const express = require('express');
const router = express.Router();
const { bot } = require('../config/telegram');

router.post('/webhook', (req, res) => {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (secret && req.headers['x-telegram-bot-api-secret-token'] !== secret) {
    return res.sendStatus(403);
  }

  if (!req.body || typeof req.body !== 'object') {
    return res.sendStatus(400);
  }

  if (!bot) {
    return res.sendStatus(503);
  }

  if (typeof bot.handleUpdate === 'function') {
    bot.handleUpdate(req.body);
  }
  return res.sendStatus(200);
});

module.exports = router;
