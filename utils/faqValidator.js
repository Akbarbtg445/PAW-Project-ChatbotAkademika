/**
 * Modul Validasi & Sanitasi Terpusat untuk Data FAQ (Prinsip DRY)
 * Digunakan bersama oleh Express middleware, shared FAQ service, dan Telegram Bot handler.
 * @module utils/faqValidator
 */

const { sanitizeText } = require('./sanitizer');

/**
 * Nilai maksimum integer 32-bit bertanda pada PostgreSQL.
 * @constant {number}
 */
const MAX_PG_INT = 2147483647;

/**
 * @typedef {Object} FaqIdValidationResult
 * @property {boolean} valid - True apabila ID valid sebagai integer positif 32-bit.
 * @property {string} [value] - String ID yang telah dibersihkan (jika valid).
 * @property {string} [message] - Pesan kesalahan validasi (jika tidak valid).
 */

/**
 * @typedef {Object} FaqPayloadValidationResult
 * @property {boolean} valid - True apabila seluruh field FAQ valid.
 * @property {{kategori: string, pertanyaan: string, jawaban: string}} [data] - Payload tersanitasi.
 * @property {string} [message] - Pesan kesalahan validasi (jika tidak valid).
 */

/**
 * Memvalidasi parameter ID FAQ agar berupa bilangan bulat positif dalam rentang PostgreSQL INT.
 * @param {string|number|null|undefined} rawId - Nilai ID mentah dari parameter URL atau command.
 * @returns {FaqIdValidationResult} Hasil validasi ID FAQ.
 */
function validateFaqIdValue(rawId) {
  const idStr = rawId !== undefined && rawId !== null ? String(rawId).trim() : '';

  if (!/^\d+$/.test(idStr)) {
    return {
      valid: false,
      message: 'Parameter ID FAQ tidak valid. ID harus berupa angka bulat positif.'
    };
  }

  const numericId = Number(idStr);
  if (!Number.isSafeInteger(numericId) || numericId < 1 || numericId > MAX_PG_INT) {
    return {
      valid: false,
      message: `Parameter ID FAQ di luar batas yang diizinkan (1 - ${MAX_PG_INT}).`
    };
  }

  return {
    valid: true,
    value: idStr
  };
}

/**
 * Memvalidasi tipe data, panjang karakter, serta membersihkan spasi/tag HTML pada payload FAQ.
 * @param {Object} [payload={}] - Objek input FAQ mentah dari HTTP body atau command bot.
 * @param {string} [payload.kategori] - Kategori topik FAQ (2-100 karakter).
 * @param {string} [payload.pertanyaan] - Pertanyaan mahasiswa (3-500 karakter).
 * @param {string} [payload.jawaban] - Jawaban resmi kampus (3-2000 karakter).
 * @returns {FaqPayloadValidationResult} Hasil validasi beserta data yang telah disanitasi.
 */
function validateAndSanitizeFaqPayload(payload = {}) {
  const { kategori, pertanyaan, jawaban } = payload || {};

  if (
    kategori === undefined || kategori === null ||
    pertanyaan === undefined || pertanyaan === null ||
    jawaban === undefined || jawaban === null
  ) {
    return {
      valid: false,
      message: 'Field kategori, pertanyaan, dan jawaban wajib diisi'
    };
  }

  if (typeof kategori !== 'string' || typeof pertanyaan !== 'string' || typeof jawaban !== 'string') {
    return {
      valid: false,
      message: 'Field kategori, pertanyaan, dan jawaban harus bertipe teks (string).'
    };
  }

  const cleanKategori = sanitizeText(kategori);
  const cleanPertanyaan = sanitizeText(pertanyaan);
  const cleanJawaban = sanitizeText(jawaban);

  if (!cleanKategori || !cleanPertanyaan || !cleanJawaban) {
    return {
      valid: false,
      message: 'Field kategori, pertanyaan, dan jawaban tidak boleh kosong atau hanya berisi spasi/tag HTML.'
    };
  }

  if (cleanKategori.length < 2 || cleanKategori.length > 100) {
    return {
      valid: false,
      message: 'Field kategori harus memiliki panjang antara 2 hingga 100 karakter.'
    };
  }

  if (cleanPertanyaan.length < 3 || cleanPertanyaan.length > 500) {
    return {
      valid: false,
      message: 'Field pertanyaan harus memiliki panjang antara 3 hingga 500 karakter.'
    };
  }

  if (cleanJawaban.length < 3 || cleanJawaban.length > 2000) {
    return {
      valid: false,
      message: 'Field jawaban harus memiliki panjang antara 3 hingga 2000 karakter.'
    };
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

module.exports = {
  MAX_PG_INT,
  validateFaqIdValue,
  validateAndSanitizeFaqPayload
};
