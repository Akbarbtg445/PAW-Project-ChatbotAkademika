const EventEmitter = require('events');
const loggerMiddleware = require('../../../middlewares/loggerMiddleware');
const metricsService = require('../../../services/metrics.service');

describe('Unit Test - loggerMiddleware', () => {
  beforeEach(() => {
    metricsService.resetMetrics();
  });

  it('memanggil next() dan mencatat log HTTP saat event finish terpanggil', () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const req = { method: 'GET', originalUrl: '/api/faq' };
    const res = new EventEmitter();
    res.statusCode = 200;
    const next = vi.fn();

    loggerMiddleware(req, res, next);
    expect(next).toHaveBeenCalledTimes(1);

    res.emit('finish');

    expect(logSpy).toHaveBeenCalledTimes(1);
    const loggedMessage = logSpy.mock.calls[0][0];
    expect(loggedMessage).toMatch(/\[GET\] \/api\/faq - Status: 200 \(\d+ms\)/);
  });

  it('menggunakan fallback req.url apabila req.originalUrl tidak tersedia', () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const req = { method: 'POST', url: '/api/chat' };
    const res = new EventEmitter();
    res.statusCode = 201;
    const next = vi.fn();

    loggerMiddleware(req, res, next);
    res.emit('finish');

    expect(logSpy.mock.calls[0][0]).toMatch(/\[POST\] \/api\/chat - Status: 201 \(\d+ms\)/);
  });

  it('menyertakan req.requestId pada log dan merekam metrik ke metricsService', () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const req = { method: 'GET', originalUrl: '/health', requestId: 'req-trace01' };
    const res = new EventEmitter();
    res.statusCode = 200;
    const next = vi.fn();

    loggerMiddleware(req, res, next);
    res.emit('finish');

    expect(logSpy.mock.calls[0][0]).toContain('[req-trace01]');
    const snapshot = metricsService.getMetricsSnapshot();
    expect(snapshot.totalRequests).toBe(1);
    expect(snapshot.recentLogs[0].request_id).toBe('req-trace01');
  });
});
