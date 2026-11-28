const apiController = require('../../../controllers/apiController');
const FaqModel = require('../../../models/faqModel');
const {
  sampleFaqs,
  validCreateFaqPayload,
  validUpdateFaqPayload,
  invalidFaqPayloads
} = require('../../fixtures/faqs');

const createMockRes = () => {
  const res = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res;
};

describe('Unit Test - apiController', () => {
  describe('getStatus()', () => {
    it('mengembalikan status 200 dengan informasi server online yang lengkap', () => {
      const req = {};
      const res = createMockRes();

      apiController.getStatus(req, res);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          status: 'online',
          app: 'Chatbot Akademika',
          version: '1.0.0',
          serverUptime: expect.stringMatching(/\d+j \d+m \d+s/),
          memoryUsage: expect.stringMatching(/\d+ MB/)
        })
      );
    });
  });

  describe('getAllFaq()', () => {
    it('mengembalikan 200 beserta seluruh daftar FAQ', async () => {
      vi.spyOn(FaqModel, 'getAll').mockResolvedValue(sampleFaqs);
      const res = createMockRes();

      await apiController.getAllFaq({}, res);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        status: 'success',
        message: 'Berhasil mengambil seluruh data FAQ',
        data: sampleFaqs
      });
    });

    it('mengembalikan 500 jika FaqModel.getAll melempar error', async () => {
      vi.spyOn(FaqModel, 'getAll').mockRejectedValue(new Error('DB connection lost'));
      const res = createMockRes();

      await apiController.getAllFaq({}, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith({
        status: 'error',
        message: 'Gagal mengambil data FAQ',
        error: 'DB connection lost'
      });
    });
  });

  describe('getFaqById()', () => {
    it('mengembalikan 200 jika data FAQ ditemukan', async () => {
      vi.spyOn(FaqModel, 'getById').mockResolvedValue(sampleFaqs[0]);
      const res = createMockRes();

      await apiController.getFaqById({ params: { id: '1' } }, res);

      expect(FaqModel.getById).toHaveBeenCalledWith('1');
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({ status: 'success', data: sampleFaqs[0] });
    });

    it('mengembalikan 404 jika data FAQ tidak ditemukan', async () => {
      vi.spyOn(FaqModel, 'getById').mockResolvedValue(null);
      const res = createMockRes();

      await apiController.getFaqById({ params: { id: '999' } }, res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({
        status: 'fail',
        message: 'Data FAQ dengan ID 999 tidak ditemukan'
      });
    });

    it('mengembalikan 500 jika terjadi error database', async () => {
      vi.spyOn(FaqModel, 'getById').mockRejectedValue(new Error('Invalid ID syntax'));
      const res = createMockRes();

      await apiController.getFaqById({ params: { id: 'abc' } }, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'error', error: 'Invalid ID syntax' })
      );
    });
  });

  describe('createFaq()', () => {
    it('mengembalikan 201 saat payload valid dan tersimpan', async () => {
      const created = { id: 10, ...validCreateFaqPayload };
      vi.spyOn(FaqModel, 'create').mockResolvedValue(created);
      const res = createMockRes();

      await apiController.createFaq({ body: validCreateFaqPayload }, res);

      expect(FaqModel.create).toHaveBeenCalledWith(validCreateFaqPayload);
      expect(res.status).toHaveBeenCalledWith(201);
      expect(res.json).toHaveBeenCalledWith({
        status: 'success',
        message: 'Data FAQ berhasil ditambahkan',
        data: created
      });
    });

    it('mengembalikan 400 tanpa memanggil model jika field wajib kosong', async () => {
      const createSpy = vi.spyOn(FaqModel, 'create');
      const res = createMockRes();

      await apiController.createFaq({ body: invalidFaqPayloads.missingJawaban }, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(res.json).toHaveBeenCalledWith({
        status: 'fail',
        message: 'Field kategori, pertanyaan, dan jawaban wajib diisi'
      });
      expect(createSpy).not.toHaveBeenCalled();
    });

    it('mengembalikan 500 jika proses penyimpanan gagal', async () => {
      vi.spyOn(FaqModel, 'create').mockRejectedValue(new Error('Insert failed'));
      const res = createMockRes();

      await apiController.createFaq({ body: validCreateFaqPayload }, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'error', error: 'Insert failed' })
      );
    });
  });

  describe('updateFaq()', () => {
    it('mengembalikan 200 saat data berhasil diperbarui', async () => {
      const updated = { id: 1, ...validUpdateFaqPayload };
      vi.spyOn(FaqModel, 'update').mockResolvedValue(updated);
      const res = createMockRes();

      await apiController.updateFaq({ params: { id: '1' }, body: validUpdateFaqPayload }, res);

      expect(FaqModel.update).toHaveBeenCalledWith('1', validUpdateFaqPayload);
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        status: 'success',
        message: 'Data FAQ berhasil diperbarui',
        data: updated
      });
    });

    it('mengembalikan 400 jika input tidak lengkap', async () => {
      const updateSpy = vi.spyOn(FaqModel, 'update');
      const res = createMockRes();

      await apiController.updateFaq({ params: { id: '1' }, body: invalidFaqPayloads.missingKategori }, res);

      expect(res.status).toHaveBeenCalledWith(400);
      expect(updateSpy).not.toHaveBeenCalled();
    });

    it('mengembalikan 404 jika data yang akan diperbarui tidak ditemukan', async () => {
      vi.spyOn(FaqModel, 'update').mockResolvedValue(null);
      const res = createMockRes();

      await apiController.updateFaq({ params: { id: '999' }, body: validUpdateFaqPayload }, res);

      expect(res.status).toHaveBeenCalledWith(404);
    });

    it('mengembalikan 500 jika update gagal pada database', async () => {
      vi.spyOn(FaqModel, 'update').mockRejectedValue(new Error('Update failed'));
      const res = createMockRes();

      await apiController.updateFaq({ params: { id: '1' }, body: validUpdateFaqPayload }, res);

      expect(res.status).toHaveBeenCalledWith(500);
    });
  });

  describe('deleteFaq()', () => {
    it('mengembalikan 200 saat data berhasil dihapus', async () => {
      vi.spyOn(FaqModel, 'delete').mockResolvedValue(sampleFaqs[0]);
      const res = createMockRes();

      await apiController.deleteFaq({ params: { id: '1' } }, res);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        status: 'success',
        message: 'Data FAQ berhasil dihapus',
        data: sampleFaqs[0]
      });
    });

    it('mengembalikan 404 jika ID tidak ditemukan', async () => {
      vi.spyOn(FaqModel, 'delete').mockResolvedValue(null);
      const res = createMockRes();

      await apiController.deleteFaq({ params: { id: '999' } }, res);

      expect(res.status).toHaveBeenCalledWith(404);
    });

    it('mengembalikan 500 jika delete gagal pada database', async () => {
      vi.spyOn(FaqModel, 'delete').mockRejectedValue(new Error('Delete failed'));
      const res = createMockRes();

      await apiController.deleteFaq({ params: { id: '1' } }, res);

      expect(res.status).toHaveBeenCalledWith(500);
    });
  });
});
