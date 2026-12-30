/**
 * Logger Middleware & Performance Metrics Recorder
 * Mencatat setiap HTTP request yang masuk (method, path, HTTP status, durasi, X-Request-Id)
 * serta mengirim data terstruktur ke `services/metrics.service.js` untuk monitoring performa.
 * @module middlewares/loggerMiddleware
 */

const metricsService = require('../services/metrics.service');

/**
 * Middleware pencatat HTTP request sekaligus perekam metrik performa.
 * @param {import('express').Request & {requestId?: string}} req - Express request object.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next callback.
 * @returns {void}
 */
const loggerMiddleware = (req, res, next) => {
  const startTime = Date.now();
  const requestTime = new Date().toISOString();
  const method = req.method;
  const url = req.originalUrl || req.url;

  res.on('finish', () => {
    const duration = Date.now() - startTime;
    const statusCode = res.statusCode;
    const requestId = req.requestId || null;

    metricsService.recordRequest({
      timestamp: requestTime,
      request_id: requestId,
      method,
      path: url,
      status: statusCode,
      response_time_ms: duration
    });

    const reqIdSuffix = requestId ? ` [${requestId}]` : '';
    console.log(
      `[${requestTime}] [${method}] ${url} - Status: ${statusCode} (${duration}ms)${reqIdSuffix}`
    );
  });

  next();
};

module.exports = loggerMiddleware;
