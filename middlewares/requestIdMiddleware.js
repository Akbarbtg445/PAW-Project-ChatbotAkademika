/**
 * Request ID Middleware
 * Menghasilkan identitas unik (`X-Request-Id`) untuk setiap HTTP request masuk
 * agar memudahkan pelacakan log, debugging, dan analisis performa.
 * @module middlewares/requestIdMiddleware
 */

const crypto = require('crypto');

const SAFE_REQUEST_ID_REGEX = /^[A-Za-z0-9_-]{4,64}$/;

/**
 * Menghasilkan ID request unik berawalan `req-`.
 * @returns {string} Identifier unik request.
 */
function generateRequestId() {
  if (typeof crypto.randomUUID === 'function') {
    return `req-${crypto.randomUUID().slice(0, 12)}`;
  }
  return `req-${crypto.randomBytes(6).toString('hex')}`;
}

/**
 * Middleware Express untuk memasang `req.requestId` dan response header `X-Request-Id`.
 * @param {import('express').Request & {requestId?: string}} req - Express request object.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next callback.
 * @returns {void}
 */
function requestIdMiddleware(req, res, next) {
  const incomingHeader = req && req.headers ? req.headers['x-request-id'] : null;
  const incoming = typeof incomingHeader === 'string' ? incomingHeader.trim() : '';

  const requestId = SAFE_REQUEST_ID_REGEX.test(incoming)
    ? incoming
    : generateRequestId();

  req.requestId = requestId;
  if (res && typeof res.setHeader === 'function') {
    res.setHeader('X-Request-Id', requestId);
  }

  next();
}

module.exports = requestIdMiddleware;
module.exports.generateRequestId = generateRequestId;
