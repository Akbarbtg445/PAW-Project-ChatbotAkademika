/**
 * Handler Command /status untuk Admin
 * Mengambil status runtime aplikasi web, kesehatan koneksi database PostgreSQL,
 * jumlah data FAQ aktif, jumlah pola AIML, serta konfigurasi model Gemini AI.
 */

const appConfig = require('../../config/appConfig');
const sequelize = require('../../config/database');
const geminiConfig = require('../../config/gemini');
const aimlService = require('../../services/aiml.service');
const faqService = require('../../services/faq.service');
const telegramService = require('../../services/telegram.service');
const { getFormattedTimestamp } = require('../../utils/responseFormatter');

const UNAUTHORIZED_TEXT =
  'Akses ditolak. Perintah /status hanya dapat digunakan oleh admin Chatbot Akademika yang terdaftar.';

function formatUptime(uptimeSeconds) {
  const total = Math.floor(uptimeSeconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return `${hours}j ${minutes}m ${seconds}s`;
}

function registerStatusHandler(bot) {
  const handleStatus = async (msg) => {
    const chatId = msg && msg.chat ? msg.chat.id : null;
    if (!chatId) return;

    if (!telegramService.isAdminChat(chatId)) {
      await telegramService.sendMessage(chatId, UNAUTHORIZED_TEXT);
      return;
    }

    let dbStatus = 'Terhubung (PostgreSQL / Sequelize)';
    let totalFaq = 0;
    let totalCategories = 0;

    try {
      await sequelize.authenticate();
      const faqs = await faqService.getAllFaqs();
      const summary = faqService.getFaqSummary(faqs);
      totalFaq = summary.total;
      totalCategories = summary.categories.length;
    } catch (err) {
      dbStatus = `Terputus (${err.message})`;
    }

    const memoryMb = Math.round(process.memoryUsage().heapUsed / 1024 / 1024);
    const geminiStatus = process.env.GEMINI_API_KEY
      ? `Aktif (${geminiConfig.modelName})`
      : 'Belum dikonfigurasi';

    const text = [
      `STATUS SISTEM ${appConfig.APP_NAME.toUpperCase()}`,
      '',
      `Aplikasi: ${appConfig.APP_NAME} v${appConfig.APP_VERSION}`,
      `Environment: ${appConfig.ENV}`,
      `Server Uptime: ${formatUptime(process.uptime())}`,
      `Memori Heap: ${memoryMb} MB`,
      `Database: ${dbStatus}`,
      `Total FAQ Aktif: ${totalFaq} data (${totalCategories} kategori)`,
      `Pola AIML Aktif: ${aimlService.getRuleCount()} aturan`,
      `Gemini AI: ${geminiStatus}`,
      `Mode Telegram: Long Polling`,
      `Waktu Cek: ${getFormattedTimestamp().local}`
    ].join('\n');

    await telegramService.sendMessage(chatId, text);
  };

  bot.onText(/^\/status(?:@\w+)?(?:\s*$)/, handleStatus);

  return { handleStatus };
}

module.exports = registerStatusHandler;
module.exports.UNAUTHORIZED_TEXT = UNAUTHORIZED_TEXT;
