/**
 * Handler Command FAQ untuk Admin (/faq, /cari, /tambah, /hapus)
 * Menggunakan shared `services/faq.service.js` (Prinsip DRY) yang sama
 * dengan REST API (`controllers/apiController.js`) dan halaman web (`controllers/viewController.js`).
 *
 * Seluruh command dibatasi hanya untuk admin yang chat ID-nya cocok dengan TELEGRAM_CHAT_ID.
 */

const faqService = require('../../services/faq.service');
const telegramService = require('../../services/telegram.service');

const MAX_PG_INT = 2147483647;
const UNAUTHORIZED_TEXT =
  'Akses ditolak. Perintah administratif ini hanya dapat digunakan oleh admin Chatbot Akademika yang terdaftar.';

async function ensureAdmin(chatId) {
  if (!telegramService.isAdminChat(chatId)) {
    await telegramService.sendMessage(chatId, UNAUTHORIZED_TEXT);
    return false;
  }
  return true;
}

function registerFaqHandler(bot) {
  /**
   * /faq — Mengambil seluruh daftar FAQ akademik dari database PostgreSQL
   */
  const handleFaqList = async (ctx) => {
    const chatId = ctx && ctx.chat ? ctx.chat.id : null;
    if (!chatId) return;
    if (!(await ensureAdmin(chatId))) return;

    try {
      const faqs = await faqService.getAllFaqs();
      const replyText = faqService.formatFaqListText(faqs, 'DAFTAR FAQ AKADEMIK (LIVE DATABASE)');
      await telegramService.sendMessage(chatId, replyText);
    } catch (err) {
      console.error('[TELEGRAM /faq ERROR]:', err.message);
      await telegramService.sendMessage(
        chatId,
        'Gagal mengambil data FAQ dari database. Silakan coba kembali beberapa saat lagi.'
      );
    }
  };

  /**
   * /cari <kata_kunci> — Mencari FAQ di database menggunakan Sequelize parameterized query
   */
  const handleFaqSearch = async (ctx) => {
    const chatId = ctx && ctx.chat ? ctx.chat.id : null;
    if (!chatId) return;
    if (!(await ensureAdmin(chatId))) return;

    const match = ctx && ctx.match;
    const keyword = match && match[1] ? match[1].trim() : '';
    if (!keyword) {
      await telegramService.sendMessage(
        chatId,
        'Format perintah:\n/cari <kata_kunci>\n\nContoh:\n/cari KRS'
      );
      return;
    }

    try {
      const faqs = await faqService.getAllFaqs(keyword);
      const replyText = faqService.formatFaqListText(
        faqs,
        `HASIL PENCARIAN FAQ: "${keyword}"`
      );
      await telegramService.sendMessage(chatId, replyText);
    } catch (err) {
      console.error('[TELEGRAM /cari ERROR]:', err.message);
      await telegramService.sendMessage(
        chatId,
        'Gagal melakukan pencarian FAQ di database. Silakan coba kembali.'
      );
    }
  };

  /**
   * /tambah <kategori> | <pertanyaan> | <jawaban> — Menambah FAQ baru langsung dari Telegram admin
   */
  const handleFaqAdd = async (ctx) => {
    const chatId = ctx && ctx.chat ? ctx.chat.id : null;
    if (!chatId) return;
    if (!(await ensureAdmin(chatId))) return;

    const match = ctx && ctx.match;
    const rawArgs = match && match[1] ? match[1].trim() : '';
    const parts = rawArgs.split('|').map((part) => part.trim());

    if (parts.length < 3) {
      await telegramService.sendMessage(
        chatId,
        [
          'Format perintah tidak lengkap.',
          'Gunakan pemisah tanda pipa (|):',
          '/tambah <kategori> | <pertanyaan> | <jawaban>',
          '',
          'Contoh:',
          '/tambah KRS | Kapan batas revisi KRS? | Batas revisi KRS dilakukan pada minggu kedua perkuliahan melalui portal SIAKAD.'
        ].join('\n')
      );
      return;
    }

    const [kategori, pertanyaan, ...restJawaban] = parts;
    const jawaban = restJawaban.join(' | ');

    const validation = faqService.validateAndSanitizeFaqPayload({
      kategori,
      pertanyaan,
      jawaban
    });

    if (!validation.valid) {
      await telegramService.sendMessage(chatId, `Validasi gagal: ${validation.message}`);
      return;
    }

    try {
      // notify: false karena admin langsung mendapat balasan konfirmasi pada chat ini
      const created = await faqService.createFaq(validation.data, {
        notify: false,
        source: 'Telegram Bot Admin'
      });

      const confirmation = [
        'FAQ BARU BERHASIL DITAMBAHKAN VIA TELEGRAM',
        '',
        `ID FAQ: #${created.id}`,
        `Kategori: ${created.kategori}`,
        `Pertanyaan: ${created.pertanyaan}`,
        `Jawaban: ${created.jawaban}`,
        '',
        'Data kini langsung aktif pada halaman web dan basis pengetahuan AI Chatbot.'
      ].join('\n');

      await telegramService.sendMessage(chatId, confirmation);
    } catch (err) {
      console.error('[TELEGRAM /tambah ERROR]:', err.message);
      await telegramService.sendMessage(
        chatId,
        'Gagal menyimpan FAQ baru ke database. Silakan coba kembali.'
      );
    }
  };

  /**
   * /hapus <id> — Menghapus FAQ berdasarkan ID dari database
   */
  const handleFaqDelete = async (ctx) => {
    const chatId = ctx && ctx.chat ? ctx.chat.id : null;
    if (!chatId) return;
    if (!(await ensureAdmin(chatId))) return;

    const match = ctx && ctx.match;
    const idStr = match && match[1] ? match[1].trim() : '';
    if (!/^\d+$/.test(idStr)) {
      await telegramService.sendMessage(
        chatId,
        'Format perintah:\n/hapus <id_faq>\n\nContoh:\n/hapus 12'
      );
      return;
    }

    const numericId = Number(idStr);
    if (!Number.isSafeInteger(numericId) || numericId < 1 || numericId > MAX_PG_INT) {
      await telegramService.sendMessage(chatId, 'ID FAQ di luar rentang yang diizinkan.');
      return;
    }

    try {
      const deleted = await faqService.deleteFaq(idStr, {
        notify: false,
        source: 'Telegram Bot Admin'
      });

      if (!deleted) {
        await telegramService.sendMessage(chatId, `Data FAQ dengan ID #${idStr} tidak ditemukan.`);
        return;
      }

      const confirmation = [
        'FAQ BERHASIL DIHAPUS VIA TELEGRAM',
        '',
        `ID FAQ: #${deleted.id}`,
        `Kategori: ${deleted.kategori}`,
        `Pertanyaan: ${deleted.pertanyaan}`
      ].join('\n');

      await telegramService.sendMessage(chatId, confirmation);
    } catch (err) {
      console.error('[TELEGRAM /hapus ERROR]:', err.message);
      await telegramService.sendMessage(
        chatId,
        'Gagal menghapus data FAQ dari database. Silakan coba kembali.'
      );
    }
  };

  bot.hears(/^\/faq(?:@\w+)?(?:\s*$)/, handleFaqList);
  bot.hears(/^\/cari(?:@\w+)?(?:\s+([\s\S]+))?$/, handleFaqSearch);
  bot.hears(/^\/tambah(?:@\w+)?(?:\s+([\s\S]+))?$/, handleFaqAdd);
  bot.hears(/^\/hapus(?:@\w+)?(?:\s+([\s\S]+))?$/, handleFaqDelete);

  return {
    handleFaqList,
    handleFaqSearch,
    handleFaqAdd,
    handleFaqDelete
  };
}

module.exports = registerFaqHandler;
module.exports.UNAUTHORIZED_TEXT = UNAUTHORIZED_TEXT;
