/**
 * Response Formatter & Time Utility
 * Menyediakan helper format timestamp, respons JSON standar, dan format uptime proses server.
 * @module utils/responseFormatter
 */

/**
 * Memformat waktu saat ini ke format ISO-8601 dan string waktu lokal WIB (Asia/Jakarta).
 * @returns {{iso: string, local: string}} Objek timestamp ISO dan lokal Indonesia.
 */
const getFormattedTimestamp = () => {
  const now = new Date();
  return {
    iso: now.toISOString(),
    local: now.toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })
  };
};

/**
 * Membentuk objek respons JSON sukses standar.
 * @param {string} message - Pesan ringkas hasil operasi.
 * @param {*} [data=null] - Payload data hasil operasi.
 * @returns {{status: string, message: string, timestamp: string, data: *}} Objek respons sukses.
 */
const formatSuccess = (message, data = null) => {
  return {
    status: 'success',
    message,
    timestamp: new Date().toISOString(),
    data
  };
};

/**
 * Membentuk objek respons JSON error standar.
 * @param {string} message - Pesan kesalahan utama.
 * @param {*} [details=null] - Detail tambahan kesalahan (opsional).
 * @returns {{status: string, message: string, timestamp: string, details: *}} Objek respons error.
 */
const formatError = (message, details = null) => {
  return {
    status: 'error',
    message,
    timestamp: new Date().toISOString(),
    details
  };
};

/**
 * Memformat durasi uptime dalam detik menjadi format ringkas `Xj Ym Zs`.
 * Digunakan bersama oleh API status, monitoring health, dan Telegram bot `/status`.
 * @param {number} uptimeSeconds - Durasi uptime proses dalam detik.
 * @returns {string} Durasi terformat (contoh: `1j 12m 5s`).
 */
const formatUptime = (uptimeSeconds) => {
  const numeric = Number(uptimeSeconds);
  const safeTotal = Number.isFinite(numeric) && numeric > 0 ? Math.floor(numeric) : 0;
  const hours = Math.floor(safeTotal / 3600);
  const minutes = Math.floor((safeTotal % 3600) / 60);
  const seconds = safeTotal % 60;
  return `${hours}j ${minutes}m ${seconds}s`;
};

module.exports = {
  getFormattedTimestamp,
  formatSuccess,
  formatError,
  formatUptime
};
