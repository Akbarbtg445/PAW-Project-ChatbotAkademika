/**
 * Input Sanitization & Safe Output Utilities
 * Digunakan untuk membersihkan input pengguna (trimming, normalisasi spasi, strip tag HTML)
 * dan mengamankan serialisasi JSON di dalam tag <script>.
 */

/**
 * Membersihkan teks input dari spasi berlebih dan tag/markup HTML berbahaya
 * tanpa mengubah makna teks valid pengguna.
 * @param {string} input
 * @returns {string}
 */
function sanitizeText(input) {
  if (typeof input !== 'string') {
    return '';
  }

  return input
    // Hapus blok <script>...</script> dan <style>...</style> beserta isinya
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
    // Hapus tag HTML lainnya (misal <b>tes</b> -> tes, <img ...> -> '')
    .replace(/<\/?[^>]+(>|$)/g, '')
    // Hapus karakter kontrol ASCII berbahaya (kecuali newline/tab)
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    // Trim spasi di awal dan akhir teks
    .trim();
}

/**
 * Mengamankan serialisasi JSON untuk disisipkan di dalam blok <script> EJS
 * agar tidak rentan terhadap script-breakout XSS (misal </script><script>...).
 * @param {*} data
 * @returns {string}
 */
function escapeForScriptJson(data) {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

module.exports = {
  sanitizeText,
  escapeForScriptJson
};
