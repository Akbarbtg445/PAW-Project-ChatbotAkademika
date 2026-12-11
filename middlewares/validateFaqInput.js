/**
 * Middleware Validasi & Sanitasi Input Server-Side untuk REST API FAQ
 * Menerapkan:
 * 1. Validasi parameter ID (integer positif 32-bit, mencegah overflow & SQLi noise)
 * 2. Validasi ketat tipe data string, keberadaan field, dan panjang karakter
 * 3. Sanitasi input (trim spasi & pembersihan markup HTML)
 */

const { sanitizeText } = require('../utils/sanitizer');

const MAX_PG_INT = 2147483647;

/**
 * Validasi parameter :id pada endpoint /api/faq/:id
 */
const validateFaqId = (req, res, next) => {
  const rawId = req.params && req.params.id;
  const idStr = rawId !== undefined && rawId !== null ? String(rawId).trim() : '';

  if (!/^\d+$/.test(idStr)) {
    return res.status(400).json({
      status: 'fail',
      message: 'Parameter ID FAQ tidak valid. ID harus berupa angka bulat positif.'
    });
  }

  const numericId = Number(idStr);
  if (!Number.isSafeInteger(numericId) || numericId < 1 || numericId > MAX_PG_INT) {
    return res.status(400).json({
      status: 'fail',
      message: `Parameter ID FAQ di luar batas yang diizinkan (1 - ${MAX_PG_INT}).`
    });
  }

  req.params.id = idStr;
  return next();
};

/**
 * Validasi & sanitasi body untuk POST /api/faq dan PUT /api/faq/:id
 */
const validateFaqBody = (req, res, next) => {
  const { kategori, pertanyaan, jawaban } = req.body || {};

  // 1. Cek keberadaan field wajib
  if (kategori === undefined || kategori === null ||
      pertanyaan === undefined || pertanyaan === null ||
      jawaban === undefined || jawaban === null) {
    return res.status(400).json({
      status: 'fail',
      message: 'Field kategori, pertanyaan, dan jawaban wajib diisi'
    });
  }

  // 2. Cek tipe data harus string (menolak number, boolean, array, object)
  if (typeof kategori !== 'string' || typeof pertanyaan !== 'string' || typeof jawaban !== 'string') {
    return res.status(400).json({
      status: 'fail',
      message: 'Field kategori, pertanyaan, dan jawaban harus bertipe teks (string).'
    });
  }

  // 3. Sanitasi input (trim spasi berlebih & hapus markup HTML)
  const cleanKategori = sanitizeText(kategori);
  const cleanPertanyaan = sanitizeText(pertanyaan);
  const cleanJawaban = sanitizeText(jawaban);

  // 4. Cek input kosong setelah sanitasi
  if (!cleanKategori || !cleanPertanyaan || !cleanJawaban) {
    return res.status(400).json({
      status: 'fail',
      message: 'Field kategori, pertanyaan, dan jawaban tidak boleh kosong atau hanya berisi spasi/tag HTML.'
    });
  }

  // 5. Validasi batas panjang field sesuai skema database
  if (cleanKategori.length < 2 || cleanKategori.length > 100) {
    return res.status(400).json({
      status: 'fail',
      message: 'Field kategori harus memiliki panjang antara 2 hingga 100 karakter.'
    });
  }

  if (cleanPertanyaan.length < 3 || cleanPertanyaan.length > 500) {
    return res.status(400).json({
      status: 'fail',
      message: 'Field pertanyaan harus memiliki panjang antara 3 hingga 500 karakter.'
    });
  }

  if (cleanJawaban.length < 3 || cleanJawaban.length > 2000) {
    return res.status(400).json({
      status: 'fail',
      message: 'Field jawaban harus memiliki panjang antara 3 hingga 2000 karakter.'
    });
  }

  // Simpan hasil sanitasi ke req.body
  req.body.kategori = cleanKategori;
  req.body.pertanyaan = cleanPertanyaan;
  req.body.jawaban = cleanJawaban;

  return next();
};

module.exports = {
  validateFaqId,
  validateFaqBody
};
