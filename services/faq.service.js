/**
 * FAQ Shared Service Layer (Prinsip DRY - Don't Repeat Yourself)
 * =====================================================================
 * Service bersama yang digunakan oleh 3 komponen sekaligus:
 * 1. controllers/apiController.js   (REST API /api/faq)
 * 2. controllers/viewController.js  (Render halaman web Beranda & Admin)
 * 3. bot/handlers/*.handler.js      (Telegram Bot Commands: /faq, /cari, /tambah, /hapus, /status)
 *
 * Seluruh logika pengambilan data, pencarian, pemformatan teks, sanitasi,
 * serta pemicu notifikasi Telegram otomatis setelah proses bisnis berhasil
 * terpusat di satu tempat agar tidak terjadi duplikasi logika.
 */

const FaqModel = require('../models/faqModel');
const telegramService = require('./telegram.service');
const {
  validateFaqIdValue,
  validateAndSanitizeFaqPayload
} = require('../utils/faqValidator');

const TELEGRAM_MAX_MESSAGE_LENGTH = 3900;

const faqService = {
  validateFaqIdValue,
  validateAndSanitizeFaqPayload,

  /**
   * Mengambil seluruh FAQ atau mencari FAQ berdasarkan kata kunci (parameterized query).
   * @async
   * @param {string} [search=''] - Kata kunci pencarian opsional.
   * @returns {Promise<Array<Object>>} Daftar entri FAQ dari PostgreSQL.
   */
  getAllFaqs: async (search = '') => {
    const cleanSearch = typeof search === 'string' ? search.trim() : '';
    return cleanSearch ? FaqModel.search(cleanSearch) : FaqModel.getAll();
  },

  /**
   * Mengambil satu FAQ berdasarkan ID.
   * @async
   * @param {string|number} id - ID FAQ pada tabel `faq_akademik`.
   * @returns {Promise<Object|null>} Objek FAQ atau null jika tidak ditemukan.
   */
  getFaqById: async (id) => {
    return FaqModel.getById(id);
  },

  /**
   * Menyimpan FAQ baru ke database dan mengirim notifikasi ke Telegram admin
   * setelah data berhasil tersimpan.
   * @async
   * @param {{kategori: string, pertanyaan: string, jawaban: string}} data - Data FAQ tervalidasi.
   * @param {{notify?: boolean, source?: string}} [options={}] - Opsi pengiriman notifikasi.
   * @returns {Promise<Object>} Entri FAQ yang baru tersimpan.
   */
  createFaq: async ({ kategori, pertanyaan, jawaban }, options = {}) => {
    const { notify = true, source = 'Aplikasi Web (Admin Dashboard)' } = options;

    const created = await FaqModel.create({ kategori, pertanyaan, jawaban });

    if (notify && created) {
      // Non-fatal: kegagalan Telegram tidak membatalkan hasil penyimpanan database
      await telegramService.notifyAdminFaqChange('CREATE', created, source);
    }

    return created;
  },

  /**
   * Memperbarui FAQ di database dan mengirim notifikasi ke Telegram admin
   * setelah perubahan berhasil disimpan.
   * @async
   * @param {string|number} id - ID FAQ yang akan diperbarui.
   * @param {{kategori: string, pertanyaan: string, jawaban: string}} data - Data FAQ baru.
   * @param {{notify?: boolean, source?: string}} [options={}] - Opsi pengiriman notifikasi.
   * @returns {Promise<Object|null>} Entri FAQ hasil pembaruan atau null jika tidak ditemukan.
   */
  updateFaq: async (id, { kategori, pertanyaan, jawaban }, options = {}) => {
    const { notify = true, source = 'Aplikasi Web (Admin Dashboard)' } = options;

    const updated = await FaqModel.update(id, { kategori, pertanyaan, jawaban });

    if (notify && updated) {
      await telegramService.notifyAdminFaqChange('UPDATE', updated, source);
    }

    return updated;
  },

  /**
   * Menghapus FAQ dari database dan mengirim notifikasi ke Telegram admin
   * setelah penghapusan berhasil diproses.
   * @async
   * @param {string|number} id - ID FAQ yang akan dihapus.
   * @param {{notify?: boolean, source?: string}} [options={}] - Opsi pengiriman notifikasi.
   * @returns {Promise<Object|null>} Entri FAQ yang terhapus atau null jika tidak ditemukan.
   */
  deleteFaq: async (id, options = {}) => {
    const { notify = true, source = 'Aplikasi Web (Admin Dashboard)' } = options;

    const deleted = await FaqModel.delete(id);

    if (notify && deleted) {
      await telegramService.notifyAdminFaqChange('DELETE', deleted, source);
    }

    return deleted;
  },

  /**
   * Menghitung ringkasan statistik FAQ (total dan jumlah per kategori).
   * @param {Array<Object>} [faqs=[]] - Daftar entri FAQ.
   * @returns {{total: number, categories: string[], byCategory: Object<string, number>}} Ringkasan statistik FAQ.
   */
  getFaqSummary: (faqs = []) => {
    const byCategory = {};
    for (const item of faqs) {
      const cat = item && item.kategori ? item.kategori : 'Lainnya';
      byCategory[cat] = (byCategory[cat] || 0) + 1;
    }

    return {
      total: faqs.length,
      categories: Object.keys(byCategory),
      byCategory
    };
  },

  /**
   * Memformat daftar FAQ menjadi teks terstruktur untuk respons Telegram Bot
   * dengan batas aman di bawah 4096 karakter.
   * @param {Array<Object>} [faqs=[]] - Daftar entri FAQ.
   * @param {string} [header='DAFTAR FAQ AKADEMIK (DATABASE)'] - Judul header pesan.
   * @returns {string} Teks terformat siap kirim ke Telegram.
   */
  formatFaqListText: (faqs = [], header = 'DAFTAR FAQ AKADEMIK (DATABASE)') => {
    if (!Array.isArray(faqs) || faqs.length === 0) {
      return `${header}\n\nBelum ada data FAQ yang ditemukan di database.`;
    }

    const summary = faqService.getFaqSummary(faqs);
    const categorySummary = Object.entries(summary.byCategory)
      .map(([cat, count]) => `- ${cat}: ${count}`)
      .join('\n');

    const lines = [
      header,
      `Total Data: ${summary.total} FAQ`,
      '',
      'Ringkasan Kategori:',
      categorySummary,
      '',
      'Detail Data:'
    ];

    let result = lines.join('\n');
    let shownCount = 0;

    for (const item of faqs) {
      const shortAnswer = item.jawaban && item.jawaban.length > 140
        ? `${item.jawaban.slice(0, 137)}...`
        : (item.jawaban || '-');

      const entry = `\n\n#${item.id} [${item.kategori}]\nQ: ${item.pertanyaan}\nA: ${shortAnswer}`;
      if (result.length + entry.length > TELEGRAM_MAX_MESSAGE_LENGTH) {
        const remaining = faqs.length - shownCount;
        result += `\n\n...dan ${remaining} FAQ lainnya. Gunakan /cari <kata_kunci> untuk mempersempit hasil.`;
        break;
      }
      result += entry;
      shownCount += 1;
    }

    return result;
  }
};

module.exports = faqService;
