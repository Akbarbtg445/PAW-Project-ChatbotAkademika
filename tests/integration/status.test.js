const request = require('supertest');
const app = require('../../app');

describe('Integration Test - Status API & 404 Handler', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  it('GET /api/status mengembalikan 200 JSON dengan status server online', async () => {
    const res = await request(app)
      .get('/api/status')
      .set('Accept', 'application/json');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.body).toMatchObject({
      status: 'online',
      app: 'Chatbot Akademika',
      version: '1.0.0'
    });
    expect(res.body.serverUptime).toMatch(/\d+j \d+m \d+s/);
    expect(res.body.memoryUsage).toMatch(/\d+ MB/);
  });

  it('endpoint API yang tidak ada mengembalikan 404 JSON saat Accept application/json', async () => {
    const res = await request(app)
      .get('/api/endpoint-tidak-ada')
      .set('Accept', 'application/json');

    expect(res.status).toBe(404);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(res.body).toEqual({
      status: 'error',
      message: "Rute '/api/endpoint-tidak-ada' tidak ditemukan pada server."
    });
  });

  it('halaman yang tidak ada mengembalikan 404 HTML saat Accept text/html', async () => {
    const res = await request(app)
      .get('/halaman-tidak-ditemukan')
      .set('Accept', 'text/html');

    expect(res.status).toBe(404);
    expect(res.headers['content-type']).toMatch(/text\/html/);
    expect(res.text).toContain('Halaman Tidak Ditemukan');
  });

  it('metode GET pada endpoint POST /api/chat mengembalikan 404 JSON', async () => {
    const res = await request(app)
      .get('/api/chat')
      .set('Accept', 'application/json');

    expect(res.status).toBe(404);
    expect(res.body.status).toBe('error');
  });
});
