/**
 * Handler Command /start dan /help
 * Menampilkan pesan sambutan, daftar perintah bot, serta informasi otorisasi admin.
 */

const appConfig = require('../../config/appConfig');
const telegramService = require('../../services/telegram.service');

function buildAdminHelpText() {
  return [
    `Halo Admin ${appConfig.APP_NAME}! Bot Telegram aktif dan terhubung ke database PostgreSQL.`,
    '',
    'Daftar Perintah Admin:',
    '/start - Menampilkan sambutan dan panduan bot',
    '/help - Menampilkan daftar perintah bot',
    '/faq - Melihat daftar seluruh FAQ akademik di database',
    '/cari <kata_kunci> - Mencari FAQ akademik berdasarkan kata kunci',
    '/status - Melihat status server, database, AIML, dan konfigurasi AI',
    '/tambah <kategori> | <pertanyaan> | <jawaban> - Menambah FAQ baru ke database',
    '/hapus <id> - Menghapus FAQ berdasarkan ID',
    '',
    'Notifikasi Otomatis:',
    'Anda akan menerima notifikasi otomatis di sini setiap kali data FAQ ditambahkan, diperbarui, atau dihapus melalui halaman web.'
  ].join('\n');
}

function buildGuestStartText(chatId) {
  return [
    `Halo! Saya adalah Bot Admin resmi ${appConfig.APP_NAME}.`,
    '',
    `Chat ID Anda: ${chatId}`,
    '',
    'Perintah administratif pada bot ini dibatasi hanya untuk admin kampus yang terdaftar pada konfigurasi server (TELEGRAM_CHAT_ID).',
    'Untuk menanyakan informasi akademik kampus (KRS, jadwal kuliah, BAAK), silakan kunjungi aplikasi web Chatbot Akademika.'
  ].join('\n');
}

function registerStartHandler(bot) {
  const handleStartOrHelp = async (msg) => {
    const chatId = msg && msg.chat ? msg.chat.id : null;
    if (!chatId) return;

    const text = telegramService.isAdminChat(chatId)
      ? buildAdminHelpText()
      : buildGuestStartText(chatId);

    await telegramService.sendMessage(chatId, text);
  };

  bot.onText(/^\/start(?:@\w+)?(?:\s|$)/, handleStartOrHelp);
  bot.onText(/^\/help(?:@\w+)?(?:\s|$)/, handleStartOrHelp);

  return { handleStartOrHelp };
}

module.exports = registerStartHandler;
module.exports.buildAdminHelpText = buildAdminHelpText;
module.exports.buildGuestStartText = buildGuestStartText;
