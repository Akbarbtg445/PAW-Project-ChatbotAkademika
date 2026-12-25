/**
 * Konfigurasi Integrasi Telegram Bot API
 * Membaca TELEGRAM_BOT_TOKEN dan TELEGRAM_CHAT_ID dari file .env.
 *
 * Menggunakan mode Long Polling dengan `autoStart: false` agar:
 * - Hanya ada satu proses polling aktif yang dijalankan secara eksplisit lewat `bot/bot.js`
 * - Tidak menjalankan polling saat file di-import pada lingkungan automated test (`NODE_ENV=test`)
 * - Kredensial token bot tetap aman di environment variable dan tidak pernah di-hardcode
 */

require('dotenv').config();
const TelegramBot = require('node-telegram-bot-api');

const PLACEHOLDER_TOKENS = new Set([
  '',
  'your_bot_token',
  'isi-token-dari-botfather'
]);

const PLACEHOLDER_CHAT_IDS = new Set([
  '',
  'your_chat_id',
  'isi-chat-id-admin'
]);

function isTokenConfigured(token = process.env.TELEGRAM_BOT_TOKEN) {
  if (!token || typeof token !== 'string') return false;
  return !PLACEHOLDER_TOKENS.has(token.trim());
}

function isChatIdConfigured(chatId = process.env.TELEGRAM_CHAT_ID) {
  if (!chatId || typeof chatId !== 'string') return false;
  return !PLACEHOLDER_CHAT_IDS.has(chatId.trim());
}

function getAdminChatIds() {
  const raw = process.env.TELEGRAM_CHAT_ID;
  if (!isChatIdConfigured(raw)) {
    return [];
  }
  return raw
    .split(',')
    .map((id) => id.trim())
    .filter((id) => id.length > 0 && !PLACEHOLDER_CHAT_IDS.has(id));
}

function getPrimaryAdminChatId() {
  const ids = getAdminChatIds();
  return ids.length > 0 ? ids[0] : null;
}

const token = isTokenConfigured() ? process.env.TELEGRAM_BOT_TOKEN.trim() : null;

if (!token && process.env.NODE_ENV !== 'test') {
  console.warn(
    '⚠️  [TELEGRAM CONFIG] TELEGRAM_BOT_TOKEN belum diset di file .env. Fitur Telegram Bot & notifikasi otomatis dinonaktifkan.'
  );
}

/**
 * Instance singleton TelegramBot.
 * `polling: { autoStart: false }` memastikan polling hanya dimulai satu kali
 * oleh `startBot()` pada `bot/bot.js` saat aplikasi utama dijalankan.
 */
const bot = token
  ? new TelegramBot(token, { polling: { autoStart: false } })
  : null;

module.exports = {
  bot,
  isTokenConfigured,
  isChatIdConfigured,
  getAdminChatIds,
  getPrimaryAdminChatId
};
