/**
 * Entry Point Aplikasi Chatbot Akademika
 * Pengembangan Aplikasi Web (PAW) - Integrasi Database & CRUD
 */

require('dotenv').config();
const express = require('express');
const path = require('path');
const appConfig = require('./config/appConfig');
const securityHeaders = require('./middlewares/securityHeaders');
const requestIdMiddleware = require('./middlewares/requestIdMiddleware');
const loggerMiddleware = require('./middlewares/loggerMiddleware');
const errorHandler = require('./middlewares/errorHandler');
const monitoringRoutes = require('./routes/monitoringRoutes');
const viewRoutes = require('./routes/viewRoutes');
const apiRoutes = require('./routes/apiRoutes');
const chatRoutes = require('./routes/chat.routes');
// --- MODE WEBHOOK (opsional untuk produksi HTTPS; default menggunakan Long Polling) ---
// const telegramRoutes = require('./routes/telegram.routes');
const { startBot, stopBot } = require('./bot/bot');

const app = express();

// Security Headers (CSP, X-Content-Type-Options, X-Frame-Options)
app.use(securityHeaders);

// Konfigurasi View Engine (EJS)
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Pasang X-Request-Id dan Custom Middleware Logger + Metrics Recorder sebelum body parser
// agar request dengan JSON rusak (400) tetap memiliki X-Request-Id dan tercatat di metrics
app.use(requestIdMiddleware);
app.use(loggerMiddleware);

// Middleware bawaan Express untuk parsing body request
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Static files (jika diperlukan)
app.use(express.static(path.join(__dirname, 'public')));

// Routing Aplikasi
app.use('/', monitoringRoutes); // Monitoring Endpoints (/health, /ready, /api/metrics)
app.use('/', viewRoutes);       // Frontend EJS
app.use('/api', apiRoutes);     // REST API Endpoints (/api/status, /api/faq)
app.use('/api', chatRoutes);    // AI Assistant Endpoint (/api/chat)
// app.use('/api/telegram', telegramRoutes); // Opsional mode Webhook

// Middleware 404 Handler
app.use((req, res) => {
  if (req.accepts('html')) {
    res.status(404).send(`
      <div style="font-family: sans-serif; text-align: center; padding: 50px;">
        <h1 style="font-size: 48px; color: #4f46e5;">404</h1>
        <h2>Halaman Tidak Ditemukan</h2>
        <p>Endpoint yang Anda cari tidak tersedia di server Chatbot Akademika.</p>
        <a href="/" style="color: #4f46e5; text-decoration: underline;">Kembali ke Beranda</a>
      </div>
    `);
  } else {
    res.status(404).json({
      status: 'error',
      message: `Rute '${req.originalUrl}' tidak ditemukan pada server.`
    });
  }
});

// Global Error Handler Middleware (menangani JSON rusak 400 & error tak terduga 500)
app.use(errorHandler);

// Jalankan Server jika dieksekusi langsung
const PORT = process.env.PORT || appConfig.PORT || 3000;
if (require.main === module) {
  const server = app.listen(PORT, () => {
    console.log(`====================================================`);
    console.log(`  🚀 Server ${appConfig.APP_NAME} Berhasil Dijalankan!`);
    console.log(`  🌐 Frontend URL : http://localhost:${PORT}`);
    console.log(`  🔌 API Status   : http://localhost:${PORT}/api/status`);
    console.log(`  📦 API FAQ      : http://localhost:${PORT}/api/faq`);
    console.log(`  🤖 API Chat AI  : http://localhost:${PORT}/api/chat`);
    console.log(`  💚 Health Check : http://localhost:${PORT}/health | /ready | /api/metrics`);
    console.log(`  ⚙️  Environment  : ${appConfig.ENV}`);
    console.log(`====================================================`);
    console.log(`[LOGGER] Menunggu request masuk...\n`);
  });

  // Aktifkan Telegram Bot (Long Polling) pada proses yang sama (single polling instance)
  startBot();

  // Graceful shutdown agar polling Telegram berhenti bersih saat server dimatikan/restart
  const gracefulShutdown = async (signal) => {
    console.log(`\n[SYSTEM] Menerima sinyal ${signal}, menghentikan server & Telegram polling...`);
    await stopBot();
    server.close(() => {
      process.exit(0);
    });
  };

  process.once('SIGINT', () => gracefulShutdown('SIGINT'));
  process.once('SIGTERM', () => gracefulShutdown('SIGTERM'));
}

module.exports = app;