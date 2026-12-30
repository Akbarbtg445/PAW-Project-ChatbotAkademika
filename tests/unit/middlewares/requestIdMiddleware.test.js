const requestIdMiddleware = require('../../../middlewares/requestIdMiddleware');

describe('Unit Test - middlewares/requestIdMiddleware', () => {
  it('menghasilkan X-Request-Id unik berawalan req- saat header tidak dikirim', () => {
    const req = { headers: {} };
    const res = { setHeader: vi.fn() };
    const next = vi.fn();

    requestIdMiddleware(req, res, next);

    expect(req.requestId).toMatch(/^req-[A-Za-z0-9-]+$/);
    expect(res.setHeader).toHaveBeenCalledWith('X-Request-Id', req.requestId);
    expect(next).toHaveBeenCalledTimes(1);
  });

  it('mempertahankan X-Request-Id dari klien apabila formatnya aman dan valid', () => {
    const req = { headers: { 'x-request-id': 'req-custom_1234' } };
    const res = { setHeader: vi.fn() };
    const next = vi.fn();

    requestIdMiddleware(req, res, next);

    expect(req.requestId).toBe('req-custom_1234');
    expect(res.setHeader).toHaveBeenCalledWith('X-Request-Id', 'req-custom_1234');
    expect(next).toHaveBeenCalledTimes(1);
  });

  it('mengganti X-Request-Id klien yang tidak valid/berbahaya dengan ID baru', () => {
    const req = { headers: { 'x-request-id': '<script>alert(1)</script>' } };
    const res = { setHeader: vi.fn() };
    const next = vi.fn();

    requestIdMiddleware(req, res, next);

    expect(req.requestId).not.toContain('<script>');
    expect(req.requestId).toMatch(/^req-/);
    expect(next).toHaveBeenCalledTimes(1);
  });
});
