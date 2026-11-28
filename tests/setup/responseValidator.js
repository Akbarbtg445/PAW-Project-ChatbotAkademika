/**
 * Helper Validasi Bentuk Respons JSON API
 * Mengadopsi pola `periksaBentukRespons` untuk memastikan kontrak JSON dan status HTTP konsisten.
 */

function validateFaqApiResponse(body, status) {
  const errors = [];

  if (typeof body !== 'object' || body === null) {
    return ['body harus berupa objek JSON'];
  }

  if (typeof body.status !== 'string' || body.status.length === 0) {
    errors.push('field status harus berupa string tidak kosong');
  }

  if (status >= 200 && status < 300) {
    if (body.status !== 'success') {
      errors.push('status harus "success" pada respons 2xx');
    }
    if (!('data' in body)) {
      errors.push('field data wajib ada pada respons FAQ 2xx');
    }
  } else if (status >= 400 && status < 500) {
    if (body.status !== 'fail' && body.status !== 'error') {
      errors.push('status harus "fail" atau "error" pada respons 4xx');
    }
    if (typeof body.message !== 'string' || body.message.length === 0) {
      errors.push('field message harus string tidak kosong pada respons 4xx');
    }
  } else if (status >= 500) {
    if (body.status !== 'error') {
      errors.push('status harus "error" pada respons 5xx');
    }
    if (typeof body.message !== 'string' || body.message.length === 0) {
      errors.push('field message harus string tidak kosong pada respons 5xx');
    }
  }

  return errors;
}

function validateChatApiResponse(body, status) {
  const errors = [];

  if (typeof body !== 'object' || body === null) {
    return ['body harus berupa objek JSON'];
  }

  if (typeof body.success !== 'boolean') {
    errors.push('field success harus berupa boolean');
  }

  if (status >= 200 && status < 300) {
    if (body.success !== true) {
      errors.push('success harus true pada status 2xx');
    }
    if (!body.data || typeof body.data.reply !== 'string' || body.data.reply.length === 0) {
      errors.push('data.reply harus string tidak kosong pada status 2xx');
    }
    if (!body.data || !['aiml', 'gemini'].includes(body.data.source)) {
      errors.push('data.source harus "aiml" atau "gemini"');
    }
  } else {
    if (body.success !== false) {
      errors.push('success harus false pada status 4xx/5xx');
    }
    if (typeof body.message !== 'string' || body.message.length === 0) {
      errors.push('field message harus string tidak kosong pada status 4xx/5xx');
    }
  }

  return errors;
}

module.exports = {
  validateFaqApiResponse,
  validateChatApiResponse
};
