const faqService = require('../../../services/faq.service');
const FaqModel = require('../../../models/faqModel');
const telegramService = require('../../../services/telegram.service');
const { sampleFaqs, validCreateFaqPayload, validUpdateFaqPayload } = require('../../fixtures/faqs');

describe('Unit Test - faqService (Shared DRY Service Layer)', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'log').mockImplementation(() => {});
  });

  it('createFaq() memanggil notifikasi Telegram HANYA setelah FaqModel.create berhasil', async () => {
    const created = { id: 15, ...validCreateFaqPayload };
    vi.spyOn(FaqModel, 'create').mockResolvedValue(created);
    const notifySpy = vi.spyOn(telegramService, 'notifyAdminFaqChange').mockResolvedValue({ sent: true });

    const res = await faqService.createFaq(validCreateFaqPayload);

    expect(res).toEqual(created);
    expect(notifySpy).toHaveBeenCalledWith('CREATE', created, 'Aplikasi Web (Admin Dashboard)');
  });

  it('createFaq() TIDAK mengirim notifikasi apabila penyimpanan database gagal', async () => {
    vi.spyOn(FaqModel, 'create').mockRejectedValue(new Error('DB write error'));
    const notifySpy = vi.spyOn(telegramService, 'notifyAdminFaqChange');

    await expect(faqService.createFaq(validCreateFaqPayload)).rejects.toThrow('DB write error');
    expect(notifySpy).not.toHaveBeenCalled();
  });

  it('updateFaq() dan deleteFaq() tidak mengirim notifikasi apabila ID tidak ditemukan (null)', async () => {
    vi.spyOn(FaqModel, 'update').mockResolvedValue(null);
    vi.spyOn(FaqModel, 'delete').mockResolvedValue(null);
    const notifySpy = vi.spyOn(telegramService, 'notifyAdminFaqChange');

    expect(await faqService.updateFaq('999', validUpdateFaqPayload)).toBeNull();
    expect(await faqService.deleteFaq('999')).toBeNull();
    expect(notifySpy).not.toHaveBeenCalled();
  });

  it('validateAndSanitizeFaqPayload() membersihkan tag HTML berbahaya dan memvalidasi panjang', () => {
    const sanitized = faqService.validateAndSanitizeFaqPayload({
      kategori: '  <b>KRS</b>  ',
      pertanyaan: '<script>alert(1)</script>Kapan pengisian KRS?',
      jawaban: 'Minggu pertama semester baru.'
    });

    expect(sanitized.valid).toBe(true);
    expect(sanitized.data).toEqual({
      kategori: 'KRS',
      pertanyaan: 'Kapan pengisian KRS?',
      jawaban: 'Minggu pertama semester baru.'
    });

    const invalid = faqService.validateAndSanitizeFaqPayload({
      kategori: 'A',
      pertanyaan: 'Ok?',
      jawaban: 'Ya.'
    });
    expect(invalid.valid).toBe(false);
  });

  it('getFaqSummary() dan formatFaqListText() memformat ringkasan dan daftar FAQ untuk Telegram', () => {
    const summary = faqService.getFaqSummary(sampleFaqs);
    expect(summary.total).toBe(3);
    expect(summary.categories).toEqual(['KRS', 'Jadwal Kuliah', 'Administrasi BAAK']);

    const formatted = faqService.formatFaqListText(sampleFaqs);
    expect(formatted).toContain('Total Data: 3 FAQ');
    expect(formatted).toContain('#1 [KRS]');
    expect(formatted).toContain('#2 [Jadwal Kuliah]');

    const emptyText = faqService.formatFaqListText([]);
    expect(emptyText).toContain('Belum ada data FAQ');
  });
});
