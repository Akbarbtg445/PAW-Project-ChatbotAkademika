const { sequelize, Sequelize, Faq, FaqModel } = require('../../../models');
const { sampleFaqs, validCreateFaqPayload, validUpdateFaqPayload } = require('../../fixtures/faqs');

describe('Unit Test - Sequelize Faq Model & FaqModel Data Access Layer', () => {
  describe('Definisi Model Sequelize Faq', () => {
    it('models/index.js mengekspor instance sequelize, Sequelize, dan model Faq', () => {
      expect(sequelize).toBeDefined();
      expect(Sequelize).toBeDefined();
      expect(Faq).toBeDefined();
      expect(FaqModel.Model).toBe(Faq);
    });

    it('memetakan tabel faq_akademik dengan kolom dan constraint yang sesuai', () => {
      expect(Faq.getTableName()).toBe('faq_akademik');
      const attrs = Faq.getAttributes();

      expect(attrs.id.primaryKey).toBe(true);
      expect(attrs.id.autoIncrement).toBe(true);
      expect(attrs.kategori.allowNull).toBe(false);
      expect(attrs.pertanyaan.allowNull).toBe(false);
      expect(attrs.jawaban.allowNull).toBe(false);
      expect(attrs.created_at).toBeDefined();
    });
  });

  describe('Operasi CRUD FaqModel melalui Sequelize', () => {
    it('getAll() memanggil Faq.findAll dengan urutan ID DESC dan opsi raw: true', async () => {
      const findAllSpy = vi.spyOn(Faq, 'findAll').mockResolvedValue(sampleFaqs);

      const result = await FaqModel.getAll();

      expect(findAllSpy).toHaveBeenCalledWith({
        order: [['id', 'DESC']],
        raw: true
      });
      expect(result).toEqual(sampleFaqs);
    });

    it('getById() mengembalikan data FAQ jika ditemukan dan null jika tidak ditemukan', async () => {
      const findByPkSpy = vi
        .spyOn(Faq, 'findByPk')
        .mockResolvedValueOnce(sampleFaqs[0])
        .mockResolvedValueOnce(null);

      const found = await FaqModel.getById(1);
      const missing = await FaqModel.getById(999);

      expect(findByPkSpy).toHaveBeenNthCalledWith(1, 1, { raw: true });
      expect(found).toEqual(sampleFaqs[0]);
      expect(missing).toBeNull();
    });

    it('create() memanggil Faq.create dan mengonversi instance Sequelize ke objek plain', async () => {
      const createdPlain = { id: 4, ...validCreateFaqPayload };
      const mockInstance = {
        get: vi.fn().mockReturnValue(createdPlain)
      };
      const createSpy = vi.spyOn(Faq, 'create').mockResolvedValue(mockInstance);

      const result = await FaqModel.create(validCreateFaqPayload);

      expect(createSpy).toHaveBeenCalledWith(validCreateFaqPayload);
      expect(mockInstance.get).toHaveBeenCalledWith({ plain: true });
      expect(result).toEqual(createdPlain);
    });

    it('create() menangani return plain object langsung maupun null dengan aman', async () => {
      const plainData = { id: 5, ...validCreateFaqPayload };
      vi.spyOn(Faq, 'create')
        .mockResolvedValueOnce(plainData)
        .mockResolvedValueOnce(null);

      expect(await FaqModel.create(validCreateFaqPayload)).toEqual(plainData);
      expect(await FaqModel.create(validCreateFaqPayload)).toBeNull();
    });

    it('update() memperbarui record yang ditemukan dan mengembalikan plain object', async () => {
      const updatedPlain = { id: 1, ...validUpdateFaqPayload };
      const mockRecord = {
        update: vi.fn().mockResolvedValue({
          get: vi.fn().mockReturnValue(updatedPlain)
        })
      };
      vi.spyOn(Faq, 'findByPk').mockResolvedValue(mockRecord);

      const result = await FaqModel.update(1, validUpdateFaqPayload);

      expect(Faq.findByPk).toHaveBeenCalledWith(1);
      expect(mockRecord.update).toHaveBeenCalledWith(validUpdateFaqPayload);
      expect(result).toEqual(updatedPlain);
    });

    it('update() mengembalikan null jika ID tidak ditemukan', async () => {
      vi.spyOn(Faq, 'findByPk').mockResolvedValue(null);

      const result = await FaqModel.update(999, validUpdateFaqPayload);

      expect(result).toBeNull();
    });

    it('delete() menghapus record yang ditemukan dan mengembalikan data yang dihapus', async () => {
      const mockRecord = {
        get: vi.fn().mockReturnValue(sampleFaqs[0]),
        destroy: vi.fn().mockResolvedValue(1)
      };
      vi.spyOn(Faq, 'findByPk').mockResolvedValue(mockRecord);

      const result = await FaqModel.delete(1);

      expect(Faq.findByPk).toHaveBeenCalledWith(1);
      expect(mockRecord.destroy).toHaveBeenCalledTimes(1);
      expect(result).toEqual(sampleFaqs[0]);
    });

    it('delete() mengembalikan null jika ID tidak ditemukan', async () => {
      vi.spyOn(Faq, 'findByPk').mockResolvedValue(null);

      const result = await FaqModel.delete(999);

      expect(result).toBeNull();
    });
  });
});
