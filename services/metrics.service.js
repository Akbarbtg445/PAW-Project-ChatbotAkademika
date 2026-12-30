/**
 * Performance Monitoring & Metrics Service
 * Mengumpulkan metrik performa HTTP (total request, distribusi status, error 4xx/5xx,
 * persentil latency p50/p95/p99, dan penggunaan memori proses).
 * @module services/metrics.service
 */

const { formatUptime } = require('../utils/responseFormatter');

const MAX_DURATION_SAMPLES = 5000;
const MAX_RECENT_LOGS = 50;

/**
 * Menyensor nilai parameter query sensitif (token, key, password, secret, auth) sebelum dicatat ke log.
 * @param {string} rawUrl - URL atau path request mentah.
 * @returns {string} Path yang aman untuk disimpan di structured request log.
 */
function sanitizeLogPath(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '/';
  const [basePath, queryStr] = rawUrl.split('?');
  if (!queryStr) return basePath || '/';

  const sanitizedParams = queryStr.split('&').map((pair) => {
    const eqIndex = pair.indexOf('=');
    if (eqIndex === -1) return pair;
    const key = pair.slice(0, eqIndex);
    if (/(token|key|password|secret|auth)/i.test(key)) {
      return `${key}=[REDACTED]`;
    }
    return pair;
  });

  return `${basePath}?${sanitizedParams.join('&')}`;
}

let state = {
  totalRequests: 0,
  errors4xx: 0,
  errors5xx: 0,
  statusCounts: {},
  durations: [],
  recentLogs: []
};

/**
 * Menghitung nilai persentil ke-p dari array durasi dalam milidetik.
 * @param {number[]} values - Array angka durasi request (ms).
 * @param {number} percentile - Persentil target (mis. 50, 95, 99).
 * @returns {number} Nilai persentil yang dibulatkan 2 angka desimal.
 */
function calculatePercentile(values, percentile) {
  if (!Array.isArray(values) || values.length === 0) {
    return 0;
  }

  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.ceil((percentile / 100) * sorted.length) - 1;
  const boundedIndex = Math.max(0, Math.min(sorted.length - 1, index));
  return Number(sorted[boundedIndex].toFixed(2));
}

/**
 * Mencatat satu transaksi HTTP request ke dalam agregator metrik.
 * @param {Object} entry - Data request yang telah selesai diproses.
 * @param {number} entry.status - Kode status HTTP.
 * @param {number} entry.response_time_ms - Durasi pemrosesan dalam ms.
 * @returns {void}
 */
function recordRequest(entry = {}) {
  const status = Number(entry.status) || 0;
  const duration = Number.isFinite(Number(entry.response_time_ms))
    ? Math.max(0, Number(entry.response_time_ms))
    : 0;

  state.totalRequests += 1;

  if (status >= 400 && status < 500) {
    state.errors4xx += 1;
  } else if (status >= 500) {
    state.errors5xx += 1;
  }

  const statusKey = String(status);
  state.statusCounts[statusKey] = (state.statusCounts[statusKey] || 0) + 1;

  state.durations.push(duration);
  if (state.durations.length > MAX_DURATION_SAMPLES) {
    state.durations.shift();
  }

  const logRecord = {
    timestamp: entry.timestamp || new Date().toISOString(),
    request_id: entry.request_id || null,
    method: entry.method || 'UNKNOWN',
    path: sanitizeLogPath(entry.path || '/'),
    status,
    response_time_ms: Number(duration.toFixed(2))
  };

  state.recentLogs.push(logRecord);
  if (state.recentLogs.length > MAX_RECENT_LOGS) {
    state.recentLogs.shift();
  }
}

/**
 * Mengambil daftar structured JSON request logs terbaru.
 * @param {number} [limit=20] - Jumlah maksimal log yang dikembalikan.
 * @returns {Array<Object>} Daftar log terstruktur terbaru.
 */
function getRecentLogs(limit = 20) {
  const safeLimit = Math.max(1, Math.min(MAX_RECENT_LOGS, Number(limit) || 20));
  return state.recentLogs.slice(-safeLimit);
}

/**
 * Mengambil ringkasan snapshot metrik performa aplikasi saat ini.
 * @returns {Object} Ringkasan metrik performa, status HTTP, persentil, dan memori.
 */
function getMetricsSnapshot() {
  const mem = process.memoryUsage();
  return {
    totalRequests: state.totalRequests,
    errors4xx: state.errors4xx,
    errors5xx: state.errors5xx,
    statusCounts: { ...state.statusCounts },
    latencyMs: {
      p50: calculatePercentile(state.durations, 50),
      p95: calculatePercentile(state.durations, 95),
      p99: calculatePercentile(state.durations, 99)
    },
    memoryUsage: {
      heapUsedMB: Number((mem.heapUsed / 1024 / 1024).toFixed(2)),
      heapTotalMB: Number((mem.heapTotal / 1024 / 1024).toFixed(2)),
      rssMB: Number((mem.rss / 1024 / 1024).toFixed(2))
    },
    uptime: formatUptime(process.uptime()),
    recentLogs: getRecentLogs(10)
  };
}

/**
 * Mereset seluruh state metrik (digunakan untuk isolasi pengujian).
 * @returns {void}
 */
function resetMetrics() {
  state = {
    totalRequests: 0,
    errors4xx: 0,
    errors5xx: 0,
    statusCounts: {},
    durations: [],
    recentLogs: []
  };
}

module.exports = {
  sanitizeLogPath,
  calculatePercentile,
  recordRequest,
  getRecentLogs,
  getMetricsSnapshot,
  resetMetrics
};
