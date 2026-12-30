const request = require('supertest');
const app = require('../../app');
const sequelize = require('../../config/database');
const metricsService = require('../../services/metrics.service');

describe('Integration Test - Monitoring Endpoints (/health, /ready, /api/metrics) & Global Error Handler', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    metricsService.resetMetrics();
  });

  it('GET /health mengembalikan 200 OK beserta header X-Request-Id dan uptime', async () => {
    const res = await request(app).get('/health');

    expect(res.status).toBe(200);
    expect(res.headers['x-request-id']).toMatch(/^req-/);
    expect(res.body.status).toBe('ok');
    expect(res.body.service).toBe('Chatbot Akademika');
    expect(res.body.request_id).toBe(res.headers['x-request-id']);
  });

  it('GET /ready mengembalikan 200 saat database PostgreSQL terhubung dan 503 saat gagal', async () => {
    const authSpy = vi.spyOn(sequelize, 'authenticate').mockResolvedValueOnce();

    const okRes = await request(app).get('/ready');
    expect(okRes.status).toBe(200);
    expect(okRes.body.status).toBe('ready');
    expect(okRes.body.dependencies.database).toBe('connected');

    authSpy.mockRejectedValueOnce(new Error('Connection refused'));
    const failRes = await request(app).get('/ready');
    expect(failRes.status).toBe(503);
    expect(failRes.body.status).toBe('not_ready');
    expect(failRes.body.dependencies.database).toBe('disconnected');
  });

  it('GET /api/metrics mengembalikan ringkasan totalRequests, persentil p50/p95/p99, dan recentLogs', async () => {
    await request(app).get('/health');
    await request(app).get('/api/status');

    const res = await request(app).get('/api/metrics');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('success');
    expect(res.body.data.totalRequests).toBeGreaterThanOrEqual(2);
    expect(res.body.data.latencyMs).toHaveProperty('p50');
    expect(res.body.data.latencyMs).toHaveProperty('p95');
    expect(res.body.data.latencyMs).toHaveProperty('p99');
    expect(Array.isArray(res.body.data.recentLogs)).toBe(true);
  });

  it('menangani body JSON rusak dengan status 400 melalui global errorHandler', async () => {
    const res = await request(app)
      .post('/api/faq')
      .set('Content-Type', 'application/json')
      .send('{"kategori": "KRS", ');

    expect(res.status).toBe(400);
    expect(res.body.status).toBe('fail');
    expect(res.body.message).toMatch(/Format JSON/i);
    expect(res.body.request_id).toMatch(/^req-/);
  });
});
