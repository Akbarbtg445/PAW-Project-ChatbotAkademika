/**
 * Telegram Bot Runner (Long Polling Mode)
 * Mendaftarkan seluruh command handler dan memastikan hanya ada SATU
 * proses Long Polling yang aktif untuk satu bot token.
 */

const telegramConfig = require('../config/telegram');
const telegramService = require('../services/telegram.service');
const registerStartHandler = require('./handlers/start.handler');
const registerFaqHandler = require('./handlers/faq.handler');
const registerStatusHandler = require('./handlers/status.handler');

const KNOWN_COMMANDS = new Set([
  '/start',
  '/help',
  '/faq',
  '/cari',
  '/status',
  '/tambah',
  '/hapus'
]);

let isBotStarted = false;

function registerAllHandlers(bot) {
  registerStartHandler(bot);
  registerFaqHandler(bot);
  registerStatusHandler(bot);

  // Fallback untuk command yang tidak dikenal agar bot tetap responsif
  bot.on('message', async (msg) => {
    const text = msg && typeof msg.text === 'string' ? msg.text.trim() : '';
    const chatId = msg && msg.chat ? msg.chat.id : null;
    if (!chatId || !text.startsWith('/')) return;

    const commandName = text.split(/\s+/)[0].split('@')[0].toLowerCase();
    if (!KNOWN_COMMANDS.has(commandName)) {
      await telegramService.sendMessage(
        chatId,
        `Perintah "${commandName}" tidak dikenali. Ketik /help untuk melihat daftar perintah yang tersedia.`
      );
    }
  });
}

/**
 * Memulai Telegram Bot dengan mekanisme Long Polling.
 * Dilindungi oleh guard singleton `isBotStarted` agar tidak terjadi konflik
 * 409 Conflict (dua proses polling untuk token yang sama).
 */
function startBot(customBot = telegramConfig.bot) {
  if (!customBot) {
    console.warn(
      '⚠️  [TELEGRAM BOT] Bot tidak dijalankan (TELEGRAM_BOT_TOKEN belum diset di .env).'
    );
    return false;
  }

  if (isBotStarted) {
    console.warn('ℹ️  [TELEGRAM BOT] Polling sudah aktif. Mencegah duplikasi proses polling.');
    return false;
  }

  registerAllHandlers(customBot);

  customBot.on('polling_error', (err) => {
    const safeMsg = err && err.message
      ? err.message.replace(/bot\d+:[A-Za-z0-9_-]{10,}/g, 'bot[REDACTED_TOKEN]')
      : 'Unknown polling error';
    console.error(`[TELEGRAM POLLING ERROR]: ${safeMsg}`);
  });

  if (typeof customBot.startPolling === 'function') {
    customBot.startPolling();
  }

  isBotStarted = true;
  console.log('🤖 [TELEGRAM BOT] Aktif (Long Polling) - siap menerima command admin & mengirim notifikasi FAQ.');
  return true;
}

/**
 * Menghentikan Long Polling dengan bersih saat server dihentikan (SIGINT/SIGTERM)
 */
async function stopBot(customBot = telegramConfig.bot) {
  if (!isBotStarted || !customBot) {
    return false;
  }

  try {
    if (typeof customBot.stopPolling === 'function') {
      await customBot.stopPolling();
    }
  } catch (err) {
    console.error('[TELEGRAM BOT] Gagal menghentikan polling:', err.message);
  } finally {
    isBotStarted = false;
  }

  return true;
}

function getBotState() {
  return { isBotStarted };
}

module.exports = {
  startBot,
  stopBot,
  registerAllHandlers,
  getBotState
};
