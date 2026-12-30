/**
 * Global Express Error Handler Middleware
 * Menangani exception tak terduga secara terpusat tanpa membocorkan stack trace,
 * API key, maupun token rahasia kepada klien.
 * @module middlewares/errorHandler
 */

/**
 * Menyensor pola kredensial sensitif (Gemini API key & Telegram bot token) dari pesan log.
 * @param {string} text - Pesan error mentah.
 * @returns {string} Pesan error yang telah disensor.
 */
function maskSensitiveText(text) {
  if (!text || typeof text !== 'string') return 'Unknown server error';
  return text
    .replace(/AIza[0-9A-Za-z\-_]{20,}/g, '[REDACTED_API_KEY]')
    .replace(/bot\d+:[A-Za-z0-9_-]{10,}/g, 'bot[REDACTED_TOKEN]');
}

/**
 * Middleware error global Express (4 parameter).
 * @param {Error & {status?: number, type?: string}} err - Objek error Express.
 * @param {import('express').Request & {requestId?: string}} req - Express request object.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} _next - Express next callback.
 * @returns {import('express').Response}
 */
function errorHandler(err, req, res, _next) {
  const requestId = req && req.requestId ? req.requestId : null;

  // Tangani payload JSON rusak dari express.json() dengan respons 400 yang jelas
  if (err && (err.type === 'entity.parse.failed' || (err instanceof SyntaxError && err.status === 400))) {
    return res.status(400).json({
      status: 'fail',
      message: 'Format JSON pada body request tidak valid.',
      request_id: requestId
    });
  }

  const safeMessage = maskSensitiveText(err && err.message ? err.message : String(err));

  if (process.env.NODE_ENV !== 'test') {
    console.error(`[ERROR HANDLER] request_id=${requestId || '-'} message=${safeMessage}`);
  }

  return res.status(500).json({
    status: 'error',
    message: 'Terjadi kesalahan internal pada server.',
    request_id: requestId
  });
}

module.exports = errorHandler;
module.exports.maskSensitiveText = maskSensitiveText;
