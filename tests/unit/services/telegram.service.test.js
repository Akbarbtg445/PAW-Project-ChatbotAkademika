const telegramService = require('../../../services/telegram.service');

describe('Unit Test - telegramService', () => {
  const originalToken = process.env.TELEGRAM_BOT_TOKEN;
  const originalChatId = process.env.TELEGRAM_CHAT_ID;

  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'log').mockImplementation(() => {});
    telegramService.resetBotInstanceForTest();
  });

  afterEach(() => {
    process.env.TELEGRAM_BOT_TOKEN = originalToken;
    process.env.TELEGRAM_CHAT_ID = originalChatId;
    telegramService.resetBotInstanceForTest();
  });

  describe('isAdminChat()', () => {
    it('mengembalikan true apabila chatId cocok dengan TELEGRAM_CHAT_ID', () => {
      process.env.TELEGRAM_CHAT_ID = '123456789';
      expect(telegramService.isAdminChat(123456789)).toBe(true);
      expect(telegramService.isAdminChat('123456789')).toBe(true);
    });

    it('mendukung beberapa admin chat ID yang dipisahkan koma', () => {
      process.env.TELEGRAM_CHAT_ID = '111111, 222222';
      expect(telegramService.isAdminChat('111111')).toBe(true);
      expect(telegramService.isAdminChat('222222')).toBe(true);
      expect(telegramService.isAdminChat('333333')).toBe(false);
    });

    it('mengembalikan false untuk non-admin atau placeholder chat ID', () => {
      process.env.TELEGRAM_CHAT_ID = 'your_chat_id';
      expect(telegramService.isAdminChat('your_chat_id')).toBe(false);
      expect(telegramService.isAdminChat('999999')).toBe(false);
      expect(telegramService.isAdminChat(null)).toBe(false);
    });
  });

  describe('formatFaqNotification()', () => {
    const sampleFaq = {
      id: 7,
      kategori: 'KRS',
      pertanyaan: 'Kapan batas revisi KRS?',
      jawaban: 'Minggu kedua perkuliahan melalui portal SIAKAD.'
    };

    it('menyusun teks notifikasi CREATE, UPDATE, dan DELETE dengan informasi relevan', () => {
      const createMsg = telegramService.formatFaqNotification('CREATE', sampleFaq, 'Dashboard Admin');
      expect(createMsg).toContain('FAQ AKADEMIK BARU DITAMBAHKAN');
      expect(createMsg).toContain('ID FAQ: #7');
      expect(createMsg).toContain('Kategori: KRS');
      expect(createMsg).toContain('Status: Berhasil disimpan ke PostgreSQL');

      const updateMsg = telegramService.formatFaqNotification('UPDATE', sampleFaq);
      expect(updateMsg).toContain('FAQ AKADEMIK DIPERBARUI');
      expect(updateMsg).toContain('Status: Berhasil diperbarui di PostgreSQL');

      const deleteMsg = telegramService.formatFaqNotification('DELETE', sampleFaq);
      expect(deleteMsg).toContain('FAQ AKADEMIK DIHAPUS');
      expect(deleteMsg).toContain('Status: Berhasil dihapus dari PostgreSQL');
    });
  });

  describe('sendMessage() & notifyAdminFaqChange()', () => {
    it('mengirim notifikasi ke TELEGRAM_CHAT_ID saat bot dan chat ID tersedia', async () => {
      process.env.TELEGRAM_CHAT_ID = '555000111';
      const mockBot = { sendMessage: vi.fn().mockResolvedValue({ message_id: 1 }) };
      telegramService.setBotInstanceForTest(mockBot);

      const result = await telegramService.notifyAdminFaqChange('CREATE', {
        id: 10,
        kategori: 'Wisuda',
        pertanyaan: 'Apa syarat wisuda?',
        jawaban: 'Lulus sidang dan bebas pustaka.'
      });

      expect(result).toEqual({ sent: true });
      expect(mockBot.sendMessage).toHaveBeenCalledTimes(1);
      expect(mockBot.sendMessage).toHaveBeenCalledWith(
        '555000111',
        expect.stringContaining('ID FAQ: #10'),
        {}
      );
    });

    it('melewati notifikasi dengan aman jika TELEGRAM_CHAT_ID belum diset', async () => {
      process.env.TELEGRAM_CHAT_ID = '';
      const mockBot = { sendMessage: vi.fn() };
      telegramService.setBotInstanceForTest(mockBot);

      const result = await telegramService.notifyAdminFaqChange('CREATE', { id: 1 });

      expect(result).toEqual({ sent: false, reason: 'TELEGRAM_NOT_CONFIGURED' });
      expect(mockBot.sendMessage).not.toHaveBeenCalled();
    });

    it('menangani kegagalan API Telegram tanpa melempar error dan menyensor token bot', async () => {
      process.env.TELEGRAM_BOT_TOKEN = '123456:SECRET_TOKEN_ABCDE';
      process.env.TELEGRAM_CHAT_ID = '555000111';
      const mockBot = {
        sendMessage: vi.fn().mockRejectedValue(
          new Error('EFATAL: request to https://api.telegram.org/bot123456:SECRET_TOKEN_ABCDE/sendMessage failed')
        )
      };
      telegramService.setBotInstanceForTest(mockBot);

      const result = await telegramService.notifyAdminFaqChange('CREATE', {
        id: 11,
        kategori: 'KRS',
        pertanyaan: 'Tes?',
        jawaban: 'Jawaban tes.'
      });

      expect(result.sent).toBe(false);
      expect(result.reason).toBe('SEND_FAILED');
      expect(result.error).not.toContain('SECRET_TOKEN_ABCDE');
      expect(result.error).toContain('[REDACTED_TOKEN]');
    });
  });
});
