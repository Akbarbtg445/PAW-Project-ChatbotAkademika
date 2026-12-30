/**
 * Middleware Validasi & Sanitasi Input Server-Side untuk REST API FAQ.
 * Mendelegasikan seluruh aturan validasi ke modul terpusat `utils/faqValidator.js` (Prinsip DRY).
 * @module middlewares/validateFaqInput
 */

const {
  validateFaqIdValue,
  validateAndSanitizeFaqPayload
} = require('../utils/faqValidator');

/**
 * Memvalidasi parameter `:id` pada endpoint `/api/faq/:id`.
 * @param {import('express').Request} req - Express request object.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next callback.
 * @returns {void|import('express').Response}
 */
const validateFaqId = (req, res, next) => {
  const result = validateFaqIdValue(req.params && req.params.id);
  if (!result.valid) {
    return res.status(400).json({
      status: 'fail',
      message: result.message
    });
  }

  req.params.id = result.value;
  return next();
};

/**
 * Memvalidasi dan mensanitasi body request pada `POST /api/faq` dan `PUT /api/faq/:id`.
 * @param {import('express').Request} req - Express request object.
 * @param {import('express').Response} res - Express response object.
 * @param {import('express').NextFunction} next - Express next callback.
 * @returns {void|import('express').Response}
 */
const validateFaqBody = (req, res, next) => {
  const result = validateAndSanitizeFaqPayload(req.body);
  if (!result.valid) {
    return res.status(400).json({
      status: 'fail',
      message: result.message
    });
  }

  req.body.kategori = result.data.kategori;
  req.body.pertanyaan = result.data.pertanyaan;
  req.body.jawaban = result.data.jawaban;
  return next();
};

module.exports = {
  validateFaqId,
  validateFaqBody
};
