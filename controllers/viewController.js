/**
 * View Controller
 * Mengatur perenderan tampilan halaman frontend (EJS)
 */

const faqService = require('../services/faq.service');
const appConfig = require('../config/appConfig');
const { escapeForScriptJson } = require('../utils/sanitizer');

const viewController = {
  /**
   * Merender halaman beranda Chatbot Akademika beserta pertanyaan populer dari PostgreSQL.
   * @async
   * @param {import('express').Request} req - Express request object.
   * @param {import('express').Response} res - Express response object.
   * @returns {Promise<void>}
   */
  renderHome: async (req, res) => {
    try {
      // Ambil data FAQ dari database PostgreSQL melalui Shared Service (DRY)
      const faqs = await faqService.getAllFaqs();

      // Data kelompok dari PRD
      const teamMembers = [
        { name: "M. Ridho Akbar", nim: "20240140142" },
        { name: "Muhammad Fawwaz Naufal Dzulfikar", nim: "20240140122" },
        { name: "Argy Tata Maulana", nim: "20240140128" },
        { name: "Narendra Nabil Putra Wardana", nim: "20240140149" },
        { name: "Risma Mutia Dewi", nim: "20240140135" },
        { name: "Dimas Prastyo Aditama", nim: "20240140114" },
        { name: "M. Wafa Rozanu", nim: "20240140115" }
      ];

      // Shortcut pertanyaan populer dari database (atau fallback jika data masih kosong)
      const popularQuestions = faqs.length > 0
        ? faqs.slice(0, 4).map(item => item.pertanyaan)
        : [
            "Bagaimana alur pengisian KRS semester baru?",
            "Kapan batas pembayaran UKT & revisi KRS?",
            "Apa saja syarat pengajuan bebas pustaka?",
            "Bagaimana prosedur pendaftaran yudisium?"
          ];

      res.render('index', {
        title: `${appConfig.APP_NAME} - Asisten Pintar Mahasiswa`,
        appName: appConfig.APP_NAME,
        appVersion: appConfig.APP_VERSION,
        description: appConfig.DESCRIPTION,
        faqs,
        safeFaqJson: escapeForScriptJson(faqs),
        teamMembers,
        popularQuestions
      });
    } catch (error) {
      console.error('Error saat merender halaman beranda:', error.message);
      res.status(500).send(`Gagal memuat halaman dari database: ${error.message}`);
    }
  },

  /**
   * Merender halaman login staff admin BAAK.
   * @param {import('express').Request} req - Express request object.
   * @param {import('express').Response} res - Express response object.
   * @returns {void}
   */
  renderLogin: (req, res) => {
    res.render('login', {
      title: `Login Admin - ${appConfig.APP_NAME}`,
      appName: appConfig.APP_NAME,
      appVersion: appConfig.APP_VERSION
    });
  },

  /**
   * Merender halaman dashboard admin BAAK dengan dukungan pencarian database `?search=`.
   * @async
   * @param {import('express').Request} req - Express request object.
   * @param {import('express').Response} res - Express response object.
   * @returns {Promise<void>}
   */
  renderAdmin: async (req, res) => {
    try {
      const searchQuery = req && req.query && typeof req.query.search === 'string'
        ? req.query.search.trim()
        : '';

      const faqs = await faqService.getAllFaqs(searchQuery);
      const summary = faqService.getFaqSummary(faqs);
      const categories = summary.categories;

      res.render('admin', {
        title: `Dasbor Admin - ${appConfig.APP_NAME}`,
        appName: appConfig.APP_NAME,
        appVersion: appConfig.APP_VERSION,
        faqs,
        categories,
        totalFaq: faqs.length,
        searchQuery
      });
    } catch (error) {
      console.error('Error saat merender admin dashboard:', error.message);
      res.status(500).send(`Gagal memuat dashboard admin: ${error.message}`);
    }
  }
};

module.exports = viewController;