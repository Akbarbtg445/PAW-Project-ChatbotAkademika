const metricsService = require('../../../services/metrics.service');

describe('Unit Test - services/metrics.service', () => {
  beforeEach(() => {
    metricsService.resetMetrics();
  });

  it('mencatat total request, distribusi HTTP status, error 4xx/5xx, dan persentil', () => {
    const samples = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
    samples.forEach((ms, idx) => {
      const status = idx === 8 ? 404 : idx === 9 ? 500 : 200;
      metricsService.recordRequest({
        request_id: `req-${idx + 1}`,
        method: 'GET',
        path: '/api/faq',
        status,
        response_time_ms: ms
      });
    });

    const snapshot = metricsService.getMetricsSnapshot();
    expect(snapshot.totalRequests).toBe(10);
    expect(snapshot.statusCounts['200']).toBe(8);
    expect(snapshot.errors4xx).toBe(1);
    expect(snapshot.errors5xx).toBe(1);
    expect(snapshot.latencyMs.p50).toBe(50);
    expect(snapshot.latencyMs.p95).toBe(100);
    expect(snapshot.latencyMs.p99).toBe(100);
    expect(snapshot.memoryUsage.heapUsedMB).toBeGreaterThan(0);
    expect(snapshot.recentLogs).toHaveLength(10);
  });

  it('menyensor parameter query sensitif pada structured request logs', () => {
    metricsService.recordRequest({
      request_id: 'req-sec1',
      method: 'GET',
      path: '/api/faq?search=krs&token=secret123&api_key=xyz999',
      status: 200,
      response_time_ms: 12
    });

    const logs = metricsService.getRecentLogs(5);
    expect(logs[0].path).toBe('/api/faq?search=krs&token=[REDACTED]&api_key=[REDACTED]');
  });

  it('membatasi ring buffer recentLogs hingga maksimal 50 entri', () => {
    for (let i = 0; i < 65; i += 1) {
      metricsService.recordRequest({
        request_id: `req-${i}`,
        method: 'GET',
        path: '/health',
        status: 200,
        response_time_ms: 5
      });
    }

    const logs = metricsService.getRecentLogs(50);
    expect(logs).toHaveLength(50);
    expect(logs[0].request_id).toBe('req-15');
    expect(logs[49].request_id).toBe('req-64');
  });

  it('calculatePercentile menangani edge case array kosong, satu elemen, dan urutan acak', () => {
    expect(metricsService.calculatePercentile([], 50)).toBe(0);
    expect(metricsService.calculatePercentile([42], 99)).toBe(42);
    expect(metricsService.calculatePercentile([100, 10, 50, 20, 80], 50)).toBe(50);
    expect(metricsService.calculatePercentile([100, 10, 50, 20, 80], 95)).toBe(100);
  });
});
