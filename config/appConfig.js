/**
 * Application Configuration
 * Konfigurasi terpusat aplikasi Chatbot Akademika (Express MVC, PostgreSQL/Sequelize,
 * Hybrid AIML + Google Gemini AI, Security Hardening, Telegram Bot, dan Performance Monitoring).
 * @module config/appConfig
 */

/**
 * @typedef {Object} AppConfig
 * @property {string|number} PORT - Port HTTP server Express.
 * @property {string} APP_NAME - Nama aplikasi.
 * @property {string} APP_VERSION - Versi aplikasi.
 * @property {string} ENV - Lingkungan eksekusi (development, test, production).
 * @property {string} DESCRIPTION - Deskripsi singkat aplikasi.
 */

/** @type {AppConfig} */
const appConfig = {
  PORT: process.env.PORT || 3000,
  APP_NAME: 'Chatbot Akademika',
  APP_VERSION: '1.0.0',
  ENV: process.env.NODE_ENV || 'development',
  DESCRIPTION: 'Aplikasi Web Chatbot Informasi Akademik Terintegrasi dengan PostgreSQL, Hybrid AI (AIML + Gemini), Telegram Bot, dan Performance Monitoring'
};

module.exports = appConfig;
