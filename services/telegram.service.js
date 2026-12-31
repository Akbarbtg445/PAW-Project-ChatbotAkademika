/**
 * Telegram Service
 * Mengelola pengiriman pesan, notifikasi otomatis proses bisnis ke admin,
 * serta validasi otorisasi chat admin Telegram.
 *
 * Prinsip Penting:
 * 1. Kegagalan komunikasi ke Telegram Bot API TIDAK boleh menggagalkan proses bisnis web.
 * 2. Token bot dan kredensial rahasia disensor sebelum dicatat ke log.
 */

const telegramConfig = require('../config/telegram');
const { getFormattedTimestamp } = require('../utils/responseFormatter');

const ACTION_TITLES = {
  CREATE: 'FAQ AKADEMIK BARU DITAMBAHKAN',
  UPDATE: 'FAQ AKADEMIK DIPERBARUI',
  DELETE: 'FAQ AKADEMIK DIHAPUS'
};

const ACTION_STATUS_TEXT = {
  CREATE: 'Berhasil disimpan ke PostgreSQL',
  UPDATE: 'Berhasil diperbarui di PostgreSQL',
  DELETE: 'Berhasil dihapus dari PostgreSQL'
};

/**
 * Menyensor pola token Telegram Bot agar tidak pernah muncul dalam log error.
 * @param {string} message - Pesan error mentah.
 * @returns {string} Pesan error dengan token tersensor.
 */
function maskTelegramToken(message) {
  if (!message || typeof message !== 'string') return 'Unknown Telegram error';
  let masked = message.replace(/bot\d+:[A-Za-z0-9_-]{10,}/g, 'bot[REDACTED_TOKEN]');
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (token && token.length > 8) {
    masked = masked.split(token).join('[REDACTED_TOKEN]');
  }
  return masked;
}

/**
 * Memotong teks panjang agar rapi dan tidak melebihi batas pesan notifikasi Telegram.
 * @param {string} text - Teks sumber.
 * @param {number} [maxLen=220] - Panjang maksimal karakter.
 * @returns {string} Teks terpotong atau `-` jika kosong.
 */
function truncateText(text, maxLen = 220) {
  if (!text || typeof text !== 'string') return '-';
  const clean = text.trim();
  return clean.length > maxLen ? `${clean.slice(0, maxLen - 3)}...` : clean;
}

const telegramService = {
  /**
   * Memeriksa apakah chatId termasuk dalam daftar TELEGRAM_CHAT_ID admin yang diizinkan.
   * @param {string|number} chatId
   * @returns {boolean}
   */
  isAdminChat: (chatId) => {
    if (chatId === undefined || chatId === null) return false;
    const adminIds = telegramConfig.getAdminChatIds();
    if (adminIds.length === 0) return false;
    return adminIds.includes(String(chatId).trim());
  },

  /**
   * Menyusun teks notifikasi perubahan data FAQ untuk dikirim ke Telegram admin.
   * @param {'CREATE'|'UPDATE'|'DELETE'} action
   * @param {object} faq
   * @param {string} [source]
   * @returns {string}
   */
  formatFaqNotification: (action, faq, source = 'Aplikasi Web (Admin Dashboard)') => {
    const normalizedAction = ACTION_TITLES[action] ? action : 'CREATE';
    const title = ACTION_TITLES[normalizedAction];
    const statusText = ACTION_STATUS_TEXT[normalizedAction];
    const waktu = getFormattedTimestamp().local;

    return [
      title,
      '',
      `ID FAQ: #${faq && faq.id !== undefined ? faq.id : '-'}`,
      `Kategori: ${faq && faq.kategori ? faq.kategori : '-'}`,
      `Pertanyaan: ${truncateText(faq && faq.pertanyaan, 200)}`,
      `Jawaban: ${truncateText(faq && faq.jawaban, 300)}`,
      `Sumber: ${source}`,
      `Waktu: ${waktu}`,
      '',
      `Status: ${statusText}`
    ].join('\n');
  },

  /**
   * Mengirim pesan Telegram secara aman tanpa melempar error yang menghentikan aplikasi.
   * @param {string|number} chatId
   * @param {string} text
   * @param {object} [options]
   * @returns {Promise<{sent: boolean, reason?: string, error?: string}>}
   */
  sendMessage: async (chatId, text, options = {}) => {
    if (process.env.NODE_ENV === 'test' && telegramService._botOverride === undefined) {
      return { sent: false, reason: 'TEST_ENV_SKIPPED' };
    }

    const botInstance = telegramService._botOverride !== undefined
      ? telegramService._botOverride
      : telegramConfig.bot;

    if (!botInstance) {
      return { sent: false, reason: 'BOT_NOT_CONFIGURED' };
    }

    if (!chatId || !String(chatId).trim()) {
  return { sent: false, reason: 'CHAT_ID_MISSING' };
}

if (typeof text !== 'string' || !text.trim()) {
  return { sent: false, reason: 'MESSAGE_EMPTY' };
}

if (text.length > 4096) {
  return { sent: false, reason: 'MESSAGE_TOO_LONG' };
}

    try {
      if (botInstance.api && typeof botInstance.api.sendMessage === 'function') {
        await botInstance.api.sendMessage({
          chat_id: chatId,
          text,
          ...options
        });
      } else if (typeof botInstance.sendMessage === 'function') {
        await botInstance.sendMessage(chatId, text, options);
      } else {
        return { sent: false, reason: 'BOT_SEND_UNSUPPORTED' };
      }
      return { sent: true };
    } catch (err) {
      const safeError = maskTelegramToken(err && err.message ? err.message : String(err));
      console.error(`[TELEGRAM SERVICE] Gagal mengirim pesan Telegram: ${safeError}`);
      return { sent: false, reason: 'SEND_FAILED', error: safeError };
    }
  },

  /**
   * Mengirim notifikasi otomatis ke admin saat terjadi perubahan data FAQ (CREATE/UPDATE/DELETE).
   * Hanya dipanggil SETELAH operasi database berhasil diproses.
   * Jika pengiriman notifikasi gagal, fungsi hanya mencatat error dan tidak mengganggu respons web.
   *
   * @param {'CREATE'|'UPDATE'|'DELETE'} action
   * @param {object} faq
   * @param {string} [source]
   * @returns {Promise<{sent: boolean, reason?: string, error?: string}>}
   */
  notifyAdminFaqChange: async (action, faq, source = 'Aplikasi Web (Admin Dashboard)') => {
    if (process.env.NODE_ENV === 'test' && telegramService._botOverride === undefined) {
      return { sent: false, reason: 'TEST_ENV_SKIPPED' };
    }

    const adminChatId = telegramConfig.getPrimaryAdminChatId();
    const botInstance = telegramService._botOverride !== undefined
      ? telegramService._botOverride
      : telegramConfig.bot;

    if (!botInstance || !adminChatId) {
      if (process.env.NODE_ENV !== 'test') {
        console.log(
          'ℹ️  [TELEGRAM] Notifikasi admin dilewati (TELEGRAM_BOT_TOKEN atau TELEGRAM_CHAT_ID belum diset di .env)'
        );
      }
      return { sent: false, reason: 'TELEGRAM_NOT_CONFIGURED' };
    }

    const messageText = telegramService.formatFaqNotification(action, faq, source);
    return telegramService.sendMessage(adminChatId, messageText);
  },

  // Helper khusus pengujian (dependency injection untuk unit/integration test)
  _botOverride: undefined,
  setBotInstanceForTest: (mockBot) => {
    telegramService._botOverride = mockBot;
  },
  resetBotInstanceForTest: () => {
    telegramService._botOverride = undefined;
  }
};

module.exports = telegramService;
