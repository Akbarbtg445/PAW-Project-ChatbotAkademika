const viewController = require('../../../controllers/viewController');
const FaqModel = require('../../../models/faqModel');
const { sampleFaqs } = require('../../fixtures/faqs');

const createMockRes = () => {
  const res = {};
  res.render = vi.fn().mockReturnValue(res);
  res.status = vi.fn().mockReturnValue(res);
  res.send = vi.fn().mockReturnValue(res);
  return res;
};

describe('Unit Test - viewController', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  describe('renderHome()', () => {
    it('merender view index dengan data FAQ dan popularQuestions dari database', async () => {
      vi.spyOn(FaqModel, 'getAll').mockResolvedValue(sampleFaqs);
      const res = createMockRes();

      await viewController.renderHome({}, res);

      expect(res.render).toHaveBeenCalledWith(
        'index',
        expect.objectContaining({
          appName: 'Chatbot Akademika',
          faqs: sampleFaqs,
          popularQuestions: sampleFaqs.map((f) => f.pertanyaan)
        })
      );
    });

    it('menggunakan popularQuestions fallback apabila data FAQ di database kosong', async () => {
      vi.spyOn(FaqModel, 'getAll').mockResolvedValue([]);
      const res = createMockRes();

      await viewController.renderHome({}, res);

      const renderData = res.render.mock.calls[0][1];
      expect(renderData.faqs).toEqual([]);
      expect(renderData.popularQuestions).toHaveLength(4);
      expect(renderData.popularQuestions[0]).toMatch(/KRS/i);
    });

    it('mengembalikan status 500 jika database gagal dimuat', async () => {
      vi.spyOn(FaqModel, 'getAll').mockRejectedValue(new Error('DB offline'));
      const res = createMockRes();

      await viewController.renderHome({}, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.send).toHaveBeenCalledWith(expect.stringContaining('DB offline'));
    });
  });

  describe('renderLogin()', () => {
    it('merender view login dengan metadata aplikasi', () => {
      const res = createMockRes();

      viewController.renderLogin({}, res);

      expect(res.render).toHaveBeenCalledWith(
        'login',
        expect.objectContaining({
          title: 'Login Admin - Chatbot Akademika',
          appName: 'Chatbot Akademika'
        })
      );
    });
  });

  describe('renderAdmin()', () => {
    it('merender view admin dengan daftar FAQ, kategori unik, dan totalFaq', async () => {
      const faqsWithDupCat = [
        ...sampleFaqs,
        { id: 4, kategori: 'KRS', pertanyaan: 'Pertanyaan KRS lain?', jawaban: 'Jawaban lain.' }
      ];
      vi.spyOn(FaqModel, 'getAll').mockResolvedValue(faqsWithDupCat);
      const res = createMockRes();

      await viewController.renderAdmin({}, res);

      expect(res.render).toHaveBeenCalledWith(
        'admin',
        expect.objectContaining({
          totalFaq: 4,
          categories: ['KRS', 'Jadwal Kuliah', 'Administrasi BAAK']
        })
      );
    });

    it('mengembalikan status 500 jika gagal memuat data dashboard admin', async () => {
      vi.spyOn(FaqModel, 'getAll').mockRejectedValue(new Error('Query timeout'));
      const res = createMockRes();

      await viewController.renderAdmin({}, res);

      expect(res.status).toHaveBeenCalledWith(500);
      expect(res.send).toHaveBeenCalledWith(expect.stringContaining('Query timeout'));
    });
  });
});
