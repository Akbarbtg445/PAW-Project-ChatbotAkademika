const request = require('supertest');
const app = require('../../app');
const { installSequelizeStub } = require('../setup/stubDb');
const { validateFaqApiResponse } = require('../setup/responseValidator');
const {
  sampleFaqs,
  validCreateFaqPayload,
  validUpdateFaqPayload,
  invalidFaqPayloads
} = require('../fixtures/faqs');

describe('Integration Test - REST API CRUD FAQ (/api/faq) dengan Sequelize ORM', () => {
  let db;

  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    db = installSequelizeStub({ initialFaqs: sampleFaqs });
  });

  afterEach(() => {
    if (db) db.restore();
  });

  it('GET /api/faq mengembalikan 200, daftar FAQ terurut DESC, dan memanggil Sequelize findAll', async () => {
    const res = await request(app).get('/api/faq');

    expect(res.status).toBe(200);
    expect(res.headers['content-type']).toMatch(/application\/json/);
    expect(validateFaqApiResponse(res.body, res.status)).toEqual([]);
    expect(res.body.data).toHaveLength(3);
    expect(res.body.data[0].id).toBe(3);

    expect(db.calls).toHaveLength(1);
    expect(db.calls[0].operation).toBe('findAll');
    expect(db.calls[0].options).toEqual({ order: [['id', 'DESC']], raw: true });
  });

  it('GET /api/faq/:id mengembalikan 200 untuk ID yang ada dan 404 untuk ID tidak ditemukan', async () => {
    const okRes = await request(app).get('/api/faq/1');
    expect(okRes.status).toBe(200);
    expect(validateFaqApiResponse(okRes.body, okRes.status)).toEqual([]);
    expect(okRes.body.data.kategori).toBe('KRS');

    const notFoundRes = await request(app).get('/api/faq/999');
    expect(notFoundRes.status).toBe(404);
    expect(validateFaqApiResponse(notFoundRes.body, notFoundRes.status)).toEqual([]);
    expect(notFoundRes.body.message).toContain('999');
  });

  it('POST /api/faq menyimpan FAQ baru ke Sequelize dan mengembalikan 201', async () => {
    const res = await request(app)
      .post('/api/faq')
      .send(validCreateFaqPayload);

    expect(res.status).toBe(201);
    expect(validateFaqApiResponse(res.body, res.status)).toEqual([]);
    expect(res.body.data).toMatchObject(validCreateFaqPayload);
    expect(res.body.data.id).toBe(4);

    expect(db.calls).toHaveLength(1);
    expect(db.calls[0]).toEqual({ operation: 'create', payload: validCreateFaqPayload });
    expect(db.getStore()).toHaveLength(4);
  });

  it('POST /api/faq dengan payload tidak lengkap ditolak 400 tanpa memanggil Sequelize', async () => {
    const res = await request(app)
      .post('/api/faq')
      .send(invalidFaqPayloads.missingPertanyaan);

    expect(res.status).toBe(400);
    expect(validateFaqApiResponse(res.body, res.status)).toEqual([]);
    expect(db.calls).toHaveLength(0);
  });

  it('PUT /api/faq/:id memperbarui FAQ yang ada (200) dan menolak input invalid (400) maupun ID tidak ada (404)', async () => {
    const invalidRes = await request(app)
      .put('/api/faq/1')
      .send(invalidFaqPayloads.emptyBody);
    expect(invalidRes.status).toBe(400);
    expect(db.calls).toHaveLength(0);

    const notFoundRes = await request(app)
      .put('/api/faq/999')
      .send(validUpdateFaqPayload);
    expect(notFoundRes.status).toBe(404);
    expect(validateFaqApiResponse(notFoundRes.body, notFoundRes.status)).toEqual([]);

    const okRes = await request(app)
      .put('/api/faq/1')
      .send(validUpdateFaqPayload);
    expect(okRes.status).toBe(200);
    expect(validateFaqApiResponse(okRes.body, okRes.status)).toEqual([]);
    expect(okRes.body.data).toMatchObject({ id: 1, ...validUpdateFaqPayload });
  });

  it('DELETE /api/faq/:id menghapus FAQ yang ada (200) dan mengembalikan 404 untuk ID tidak ada', async () => {
    const notFoundRes = await request(app).delete('/api/faq/999');
    expect(notFoundRes.status).toBe(404);
    expect(validateFaqApiResponse(notFoundRes.body, notFoundRes.status)).toEqual([]);

    const okRes = await request(app).delete('/api/faq/2');
    expect(okRes.status).toBe(200);
    expect(validateFaqApiResponse(okRes.body, okRes.status)).toEqual([]);
    expect(okRes.body.data.id).toBe(2);
    expect(db.getStore()).toHaveLength(2);
  });

  it('alur CRUD lengkap end-to-end: POST -> GET -> PUT -> DELETE -> GET (404)', async () => {
    const created = await request(app).post('/api/faq').send(validCreateFaqPayload);
    expect(created.status).toBe(201);
    const newId = created.body.data.id;

    const fetched = await request(app).get(`/api/faq/${newId}`);
    expect(fetched.status).toBe(200);
    expect(fetched.body.data.kategori).toBe(validCreateFaqPayload.kategori);

    const updated = await request(app).put(`/api/faq/${newId}`).send(validUpdateFaqPayload);
    expect(updated.status).toBe(200);
    expect(updated.body.data.kategori).toBe(validUpdateFaqPayload.kategori);

    const deleted = await request(app).delete(`/api/faq/${newId}`);
    expect(deleted.status).toBe(200);

    const afterDelete = await request(app).get(`/api/faq/${newId}`);
    expect(afterDelete.status).toBe(404);
  });

  it('mengembalikan 500 JSON apabila koneksi database Sequelize mengalami kegagalan', async () => {
    db.restore();
    db = installSequelizeStub({ shouldFail: true });

    const resGet = await request(app).get('/api/faq');
    expect(resGet.status).toBe(500);
    expect(validateFaqApiResponse(resGet.body, resGet.status)).toEqual([]);

    const resPost = await request(app).post('/api/faq').send(validCreateFaqPayload);
    expect(resPost.status).toBe(500);
    expect(validateFaqApiResponse(resPost.body, resPost.status)).toEqual([]);
  });
});
