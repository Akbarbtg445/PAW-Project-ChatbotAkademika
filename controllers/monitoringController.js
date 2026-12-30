/**
 * Monitoring Controller
 * Menyediakan endpoint observabilitas & kesehatan sistem:
 * - GET /health      : Liveness check proses aplikasi
 * - GET /ready       : Readiness check koneksi database PostgreSQL
 * - GET /api/metrics : Ringkasan metrik performa (p50, p95, p99, status, memori, recentLogs)
 * @module controllers/monitoringController
 */

const appConfig = require('../config/appConfig');
const sequelize = require('../config/database');
const metricsService = require('../services/metrics.service');
const { getFormattedTimestamp, formatUptime } = require('../utils/responseFormatter');

const monitoringController = {
  /**
   * GET /health — Memeriksa apakah server Express hidup dan dapat merespons.
   * @param {import('express').Request & {requestId?: string}} req - Express request object.
   * @param {import('express').Response} res - Express response object.
   * @returns {import('express').Response}
   */
  getHealth: (req, res) => {
    const uptimeSeconds = Math.floor(process.uptime());
    return res.status(200).json({
      status: 'ok',
      service: appConfig.APP_NAME,
      version: appConfig.APP_VERSION,
      environment: appConfig.ENV,
      uptime: formatUptime(uptimeSeconds),
      uptimeSeconds,
      timestamp: getFormattedTimestamp().iso,
      request_id: req.requestId || null
    });
  },

  /**
   * GET /ready — Memeriksa kesiapan aplikasi dan dependensi database PostgreSQL.
   * @async
   * @param {import('express').Request & {requestId?: string}} req - Express request object.
   * @param {import('express').Response} res - Express response object.
   * @returns {Promise<import('express').Response>}
   */
  getReady: async (req, res) => {
    const timestamp = getFormattedTimestamp().iso;
    try {
      await sequelize.authenticate();
      return res.status(200).json({
        status: 'ready',
        service: appConfig.APP_NAME,
        dependencies: {
          database: 'connected'
        },
        timestamp,
        request_id: req.requestId || null
      });
    } catch (_error) {
      return res.status(503).json({
        status: 'not_ready',
        service: appConfig.APP_NAME,
        dependencies: {
          database: 'disconnected'
        },
        message: 'Database PostgreSQL belum siap menerima koneksi.',
        timestamp,
        request_id: req.requestId || null
      });
    }
  },

  /**
   * GET /api/metrics — Mengembalikan metrik performa HTTP, persentil latency, memori, dan structured logs.
   * @param {import('express').Request & {requestId?: string}} req - Express request object.
   * @param {import('express').Response} res - Express response object.
   * @returns {import('express').Response}
   */
  getMetrics: (req, res) => {
    return res.status(200).json({
      status: 'success',
      data: metricsService.getMetricsSnapshot(),
      timestamp: getFormattedTimestamp().iso,
      request_id: req.requestId || null
    });
  }
};

module.exports = monitoringController;
