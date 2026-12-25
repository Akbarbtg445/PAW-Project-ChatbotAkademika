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
const { sanitizeText } = require('../utils/sanitizer');

const TELEGRAM_MAX_MESSAGE_LENGTH = 3900;

/**
 * Validasi dan sanitasi payload FAQ agar dapat dipakai ulang
 * baik dari REST API maupun dari command Telegram admin.
 * @param {{ kategori?: string, pertanyaan?: string, jawaban?: string }} payload
 */
function validateAndSanitizeFaqPayload(payload = {}) {
  const { kategori, pertanyaan, jawaban } = payload;

  if (
    kategori === undefined || kategori === null ||
    pertanyaan === undefined || pertanyaan === null ||
    jawaban === undefined || jawaban === null
  ) {
    return { valid: false, message: 'Field kategori, pertanyaan, dan jawaban wajib diisi.' };
  }

  if (typeof kategori !== 'string' || typeof pertanyaan !== 'string' || typeof jawaban !== 'string') {
    return { valid: false, message: 'Field kategori, pertanyaan, dan jawaban harus bertipe teks.' };
  }

  const cleanKategori = sanitizeText(kategori);
  const cleanPertanyaan = sanitizeText(pertanyaan);
  const cleanJawaban = sanitizeText(jawaban);

  if (!cleanKategori || !cleanPertanyaan || !cleanJawaban) {
    return { valid: false, message: 'Field kategori, pertanyaan, dan jawaban tidak boleh kosong.' };
  }

  if (cleanKategori.length < 2 || cleanKategori.length > 100) {
    return { valid: false, message: 'Kategori harus memiliki panjang antara 2 hingga 100 karakter.' };
  }

  if (cleanPertanyaan.length < 3 || cleanPertanyaan.length > 500) {
    return { valid: false, message: 'Pertanyaan harus memiliki panjang antara 3 hingga 500 karakter.' };
  }

  if (cleanJawaban.length < 3 || cleanJawaban.length > 2000) {
    return { valid: false, message: 'Jawaban harus memiliki panjang antara 3 hingga 2000 karakter.' };
  }

  return {
    valid: true,
    data: {
      kategori: cleanKategori,
      pertanyaan: cleanPertanyaan,
      jawaban: cleanJawaban
    }
  };
}

const faqService = {
  validateAndSanitizeFaqPayload,

  /**
   * Mengambil seluruh FAQ atau mencari FAQ berdasarkan kata kunci (parameterized query)
   * @param {string} [search]
   */
  getAllFaqs: async (search = '') => {
    const cleanSearch = typeof search === 'string' ? search.trim() : '';
    return cleanSearch ? FaqModel.search(cleanSearch) : FaqModel.getAll();
  },

  /**
   * Mengambil satu FAQ berdasarkan ID
   * @param {string|number} id
   */
  getFaqById: async (id) => {
    return FaqModel.getById(id);
  },

  /**
   * Menyimpan FAQ baru ke database dan mengirim notifikasi ke Telegram admin
   * SETELAH data berhasil tersimpan.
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
   * SETELAH perubahan berhasil disimpan.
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
   * SETELAH penghapusan berhasil diproses.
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
   * Menghitung ringkasan statistik FAQ (total & jumlah per kategori)
   * @param {Array<object>} faqs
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
   * Memformat daftar FAQ menjadi teks terstruktur untuk respons Telegram Bot.
   * Memastikan panjang pesan aman di bawah batas maksimal Telegram (4096 karakter).
   * @param {Array<object>} faqs
   * @param {string} [header]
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
