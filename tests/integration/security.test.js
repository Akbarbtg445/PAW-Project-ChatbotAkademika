const request = require('supertest');
const app = require('../../app');
const { installSequelizeStub } = require('../setup/stubDb');
const { sampleFaqs } = require('../fixtures/faqs');
const { sanitizeText, escapeForScriptJson } = require('../../utils/sanitizer');

describe('Integration Test - Week 12 Security Testing (Validation, Sanitization, Escaping, SQLi, XSS)', () => {
  let db;

  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    db = installSequelizeStub({ initialFaqs: sampleFaqs });
  });

  afterEach(() => {
    if (db) db.restore();
  });

  describe('1. Validasi Input Server-Side', () => {
    it('menolak angka sangat besar pada parameter ID (400)', async () => {
      const res = await request(app).get('/api/faq/99999999999999999999');
      expect(res.status).toBe(400);
      expect(res.body.status).toBe('fail');
      expect(res.body.message).toMatch(/di luar batas/i);
      expect(db.calls).toHaveLength(0);
    });

    it('menolak field kurang satu pada POST /api/faq (400)', async () => {
      const res = await request(app)
        .post('/api/faq')
        .send({ kategori: 'KRS', pertanyaan: 'Kapan pengisian KRS?' });
      expect(res.status).toBe(400);
      expect(res.body.status).toBe('fail');
      expect(db.calls).toHaveLength(0);
    });

    it('menolak tipe data tidak sesuai (number/boolean/array) pada POST /api/faq (400)', async () => {
      const res = await request(app)
        .post('/api/faq')
        .send({ kategori: 1234567890, pertanyaan: 99999, jawaban: true });
      expect(res.status).toBe(400);
      expect(res.body.status).toBe('fail');
      expect(res.body.message).toMatch(/string/i);
      expect(db.calls).toHaveLength(0);
    });

    it('menolak input kosong atau spasi saja pada POST /api/faq (400)', async () => {
      const res = await request(app)
        .post('/api/faq')
        .send({ kategori: '   ', pertanyaan: '   ', jawaban: '   ' });
      expect(res.status).toBe(400);
      expect(res.body.status).toBe('fail');
      expect(db.calls).toHaveLength(0);
    });
  });

  describe('2. Sanitasi Input (Input Sanitization)', () => {
    it('menghapus spasi depan/belakang dan tag HTML pada POST /api/faq', async () => {
      const res = await request(app)
        .post('/api/faq')
        .send({
          kategori: '  Akademik  ',
          pertanyaan: '  Rizki Ramadan  ',
          jawaban: '<b>tes</b> informasi resmi'
        });

      expect(res.status).toBe(201);
      expect(res.body.data.kategori).toBe('Akademik');
      expect(res.body.data.pertanyaan).toBe('Rizki Ramadan');
      expect(res.body.data.jawaban).toBe('tes informasi resmi');
    });

    it('sanitizeText membersihkan tag script dan HTML sambil mempertahankan teks valid', () => {
      expect(sanitizeText('  Rizki Ramadan  ')).toBe('Rizki Ramadan');
      expect(sanitizeText('<b>tes</b>')).toBe('tes');
      expect(sanitizeText('<script>alert(1)</script>Halo Akademik')).toBe('Halo Akademik');
    });
  });

  describe('3. HTML Escaping (EJS Auto-Escape & Safe Script JSON)', () => {
    it('GET /admin?search= melakukan auto-escape pada payload <b>apa gitu</b> dan <img onerror>', async () => {
      const res1 = await request(app).get('/admin').query({ search: '<b>apa gitu</b>' });
      expect(res1.status).toBe(200);
      expect(res1.text).toContain('&lt;b&gt;apa gitu&lt;/b&gt;');
      expect(res1.text).not.toContain('><b>apa gitu</b><');

      const res2 = await request(app).get('/admin').query({ search: '<img src=x onerror=alert(1)>' });
      expect(res2.status).toBe(200);
      expect(res2.text).toContain('&lt;img src=x onerror=alert(1)&gt;');
    });

    it('escapeForScriptJson mengamankan karakter < dan > agar mencegah script-breakout', () => {
      const escaped = escapeForScriptJson([{ text: '</script><script>alert(1)</script>' }]);
      expect(escaped).not.toContain('</script>');
      expect(escaped).toContain('\\u003c/script\\u003e');
    });
  });

  describe('4. SQL Injection Protection', () => {
    it("menolak payload SQL Injection pada parameter ID (/api/faq/' OR '1'='1) dengan 400", async () => {
      const res = await request(app).get("/api/faq/'%20OR%20'1'='1");
      expect(res.status).toBe(400);
      expect(res.body.status).toBe('fail');
      expect(db.calls).toHaveLength(0);
    });

    it("GET /api/faq?search=' OR '1'='1 menggunakan Sequelize parameterized query (Op.iLike)", async () => {
      const res = await request(app).get('/api/faq').query({ search: "' OR '1'='1" });
      expect(res.status).toBe(200);
      expect(db.calls).toHaveLength(1);
      expect(db.calls[0].operation).toBe('findAll');
      expect(db.calls[0].options.where).toBeDefined();
    });
  });

  describe('5. XSS & Security Headers (CSP)', () => {
    it('menyertakan header Content-Security-Policy, X-Content-Type-Options, dan X-Frame-Options', async () => {
      const res = await request(app).get('/');
      expect(res.status).toBe(200);
      expect(res.headers['content-security-policy']).toContain("default-src 'self'");
      expect(res.headers['content-security-policy']).toContain("object-src 'none'");
      expect(res.headers['x-content-type-options']).toBe('nosniff');
      expect(res.headers['x-frame-options']).toBe('DENY');
    });
  });
});
