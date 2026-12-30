const errorHandler = require('../../../middlewares/errorHandler');
const { maskSensitiveText } = errorHandler;

const createMockRes = () => {
  const res = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res;
};

describe('Unit Test - middlewares/errorHandler', () => {
  it('mengembalikan 400 Bad Request untuk payload JSON rusak (entity.parse.failed)', () => {
    const err = Object.assign(new SyntaxError('Unexpected token } in JSON'), {
      status: 400,
      type: 'entity.parse.failed'
    });
    const req = { requestId: 'req-abc123' };
    const res = createMockRes();

    errorHandler(err, req, res, vi.fn());

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      status: 'fail',
      message: 'Format JSON pada body request tidak valid.',
      request_id: 'req-abc123'
    });
  });

  it('mengembalikan 500 aman tanpa membocorkan stack trace untuk error tak terduga', () => {
    const err = new Error('Fatal crash with secret AIzaSyDummySecretKey123456789012345');
    const req = { requestId: 'req-xyz999' };
    const res = createMockRes();

    errorHandler(err, req, res, vi.fn());

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      status: 'error',
      message: 'Terjadi kesalahan internal pada server.',
      request_id: 'req-xyz999'
    });
  });

  it('maskSensitiveText menyensor pola API key Gemini dan token Bot Telegram', () => {
    const masked = maskSensitiveText(
      'Failed key AIzaSyAbCdEfGhIjKlMnOpQrStUvWxYz12345 and bot123456789:AAH_secretTokenValue12345'
    );
    expect(masked).toContain('[REDACTED_API_KEY]');
    expect(masked).toContain('bot[REDACTED_TOKEN]');
    expect(masked).not.toContain('AIzaSy');
    expect(masked).not.toContain('AAH_secretTokenValue12345');
  });
});
