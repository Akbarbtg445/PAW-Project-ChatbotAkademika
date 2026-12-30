/**
 * API Controller
 * Menangani request untuk endpoint API:
 * - GET    /api/status
 * - GET    /api/faq
 * - GET    /api/faq/:id
 * - POST   /api/faq
 * - PUT    /api/faq/:id
 * - DELETE /api/faq/:id
 */

const faqService = require('../services/faq.service');
const appConfig = require('../config/appConfig');
const { getFormattedTimestamp, formatUptime } = require('../utils/responseFormatter');

const apiController = {
  /**
   * GET /api/status — Mengembalikan status aplikasi dan server dalam format JSON.
   * @param {import('express').Request} req - Express request object.
   * @param {import('express').Response} res - Express response object.
   * @returns {import('express').Response} Respons JSON status server.
   */
  getStatus: (req, res) => {
    const uptimeFormatted = formatUptime(process.uptime());

    const statusResponse = {
      status: "online",
      message: "Server Chatbot Akademika berjalan dengan baik",
      app: appConfig.APP_NAME,
      version: appConfig.APP_VERSION,
      environment: appConfig.ENV,
      serverUptime: uptimeFormatted,
      timestamp: getFormattedTimestamp().iso,
      memoryUsage: `${Math.round(process.memoryUsage().heapUsed / 1024 / 1024)} MB`
    };

    return res.status(200).json(statusResponse);
  },

  /**
   * GET /api/faq — Mengambil seluruh data FAQ dari PostgreSQL (mendukung `?search=`).
   * @async
   * @param {import('express').Request} req - Express request object.
   * @param {import('express').Response} res - Express response object.
   * @returns {Promise<import('express').Response>} Respons JSON daftar FAQ.
   */
  getAllFaq: async (req, res) => {
    try {
      const search = req && req.query && typeof req.query.search === 'string'
        ? req.query.search.trim()
        : '';

      const data = await faqService.getAllFaqs(search);

      return res.status(200).json({
        status: 'success',
        message: 'Berhasil mengambil seluruh data FAQ',
        data
      });
    } catch (error) {
      return res.status(500).json({
        status: 'error',
        message: 'Gagal mengambil data FAQ',
        error: error.message
      });
    }
  },

  /**
   * GET /api/faq/:id — Mengambil detail satu data FAQ berdasarkan ID.
   * @async
   * @param {import('express').Request} req - Express request object dengan `params.id`.
   * @param {import('express').Response} res - Express response object.
   * @returns {Promise<import('express').Response>} Respons JSON detail FAQ atau 404.
   */
  getFaqById: async (req, res) => {
    try {
      const data = await faqService.getFaqById(req.params.id);
      if (!data) {
        return res.status(404).json({
          status: 'fail',
          message: `Data FAQ dengan ID ${req.params.id} tidak ditemukan`
        });
      }
      return res.status(200).json({
        status: 'success',
        data
      });
    } catch (error) {
      return res.status(500).json({
        status: 'error',
        message: 'Gagal mengambil detail data FAQ',
        error: error.message
      });
    }
  },

  /**
   * POST /api/faq — Menambahkan data FAQ baru ke PostgreSQL dan memicu notifikasi Telegram.
   * @async
   * @param {import('express').Request} req - Express request object dengan body FAQ.
   * @param {import('express').Response} res - Express response object.
   * @returns {Promise<import('express').Response>} Respons JSON 201 atau error.
   */
  createFaq: async (req, res) => {
    try {
      const { kategori, pertanyaan, jawaban } = req.body;
      if (!kategori || !pertanyaan || !jawaban) {
        return res.status(400).json({
          status: 'fail',
          message: 'Field kategori, pertanyaan, dan jawaban wajib diisi'
        });
      }

      const newData = await faqService.createFaq(
        { kategori, pertanyaan, jawaban },
        { source: 'Aplikasi Web (Admin Dashboard / REST API)' }
      );
      return res.status(201).json({
        status: 'success',
        message: 'Data FAQ berhasil ditambahkan',
        data: newData
      });
    } catch (error) {
      return res.status(500).json({
        status: 'error',
        message: 'Gagal menambahkan data FAQ',
        error: error.message
      });
    }
  },

  /**
   * PUT /api/faq/:id — Memperbarui data FAQ berdasarkan ID.
   * @async
   * @param {import('express').Request} req - Express request object dengan `params.id` dan body baru.
   * @param {import('express').Response} res - Express response object.
   * @returns {Promise<import('express').Response>} Respons JSON 200 atau 404.
   */
  updateFaq: async (req, res) => {
    try {
      const { kategori, pertanyaan, jawaban } = req.body;
      if (!kategori || !pertanyaan || !jawaban) {
        return res.status(400).json({
          status: 'fail',
          message: 'Field kategori, pertanyaan, dan jawaban wajib diisi'
        });
      }

      const updatedData = await faqService.updateFaq(
        req.params.id,
        { kategori, pertanyaan, jawaban },
        { source: 'Aplikasi Web (Admin Dashboard / REST API)' }
      );
      if (!updatedData) {
        return res.status(404).json({
          status: 'fail',
          message: `Data FAQ dengan ID ${req.params.id} tidak ditemukan`
        });
      }

      return res.status(200).json({
        status: 'success',
        message: 'Data FAQ berhasil diperbarui',
        data: updatedData
      });
    } catch (error) {
      return res.status(500).json({
        status: 'error',
        message: 'Gagal memperbarui data FAQ',
        error: error.message
      });
    }
  },

  /**
   * DELETE /api/faq/:id — Menghapus data FAQ berdasarkan ID.
   * @async
   * @param {import('express').Request} req - Express request object dengan `params.id`.
   * @param {import('express').Response} res - Express response object.
   * @returns {Promise<import('express').Response>} Respons JSON 200 atau 404.
   */
  deleteFaq: async (req, res) => {
    try {
      const deletedData = await faqService.deleteFaq(
        req.params.id,
        { source: 'Aplikasi Web (Admin Dashboard / REST API)' }
      );
      if (!deletedData) {
        return res.status(404).json({
          status: 'fail',
          message: `Data FAQ dengan ID ${req.params.id} tidak ditemukan`
        });
      }

      return res.status(200).json({
        status: 'success',
        message: 'Data FAQ berhasil dihapus',
        data: deletedData
      });
    } catch (error) {
      return res.status(500).json({
        status: 'error',
        message: 'Gagal menghapus data FAQ',
        error: error.message
      });
    }
  }
};

module.exports = apiController;