const request = require('supertest');
const app = require('../../app');
const { installSequelizeStub } = require('../setup/stubDb');
const { sampleFaqs } = require('../fixtures/faqs');

describe('Integration Test - Frontend EJS View Routes (/, /login, /admin)', () => {
  let db;

  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    db = installSequelizeStub({ initialFaqs: sampleFaqs });
  });

  afterEach(() => {
    if (db) db.restore();
  });

  it('GET / merender halaman beranda HTML dengan daftar pertanyaan populer dari Sequelize', async () => {
    const res = await request(app).get('/');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/html/);
    expect(res.text).toContain('Chatbot Akademika');
    expect(res.text).toContain('Kapan jadwal pengisian KRS semester ganjil dan genap?');
    expect(db.calls.some((c) => c.operation === 'findAll')).toBe(true);
  });

  it('GET /login merender halaman portal login admin tanpa memanggil database', async () => {
    const res = await request(app).get('/login');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/html/);
    expect(res.text).toContain('Portal Admin BAAK');
    expect(db.calls).toHaveLength(0);
  });

  it('GET /admin merender dasbor admin dengan data FAQ dan statistik dari Sequelize', async () => {
    const res = await request(app).get('/admin');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/text\/html/);
    expect(res.text).toContain('Daftar Pengetahuan FAQ Akademik');
    expect(res.text).toContain('Administrasi BAAK');
    expect(db.calls.some((c) => c.operation === 'findAll')).toBe(true);
  });

  it('GET / dan GET /admin mengembalikan status 500 jika database gagal diakses', async () => {
    db.restore();
    db = installSequelizeStub({ shouldFail: true });

    const homeRes = await request(app).get('/');
    expect(homeRes.status).toBe(500);
    expect(homeRes.text).toContain('Gagal memuat halaman dari database');

    const adminRes = await request(app).get('/admin');
    expect(adminRes.status).toBe(500);
    expect(adminRes.text).toContain('Gagal memuat dashboard admin');
  });
});
