const request = require('supertest');
const app = require('../../app');
const sequelize = require('../../config/database');
const telegramService = require('../../services/telegram.service');
const { startBot, stopBot, registerAllHandlers, getBotState } = require('../../bot/bot');
const { installSequelizeStub } = require('../setup/stubDb');
const { sampleFaqs, validCreateFaqPayload, validUpdateFaqPayload } = require('../fixtures/faqs');

/**
 * Fake TelegramBot untuk menguji command handler & Long Polling secara deterministik
 */
function createMockTelegramBot() {
  const hearsHandlers = [];
  const eventListeners = {};
  const sendMessage = vi.fn().mockResolvedValue({ message_id: 101 });

  return {
    sendMessage,
    api: { sendMessage },
    startPolling: vi.fn().mockResolvedValue(undefined),
    stop: vi.fn().mockResolvedValue(undefined),
    catch: vi.fn(),
    hears: vi.fn((regex, cb) => {
      hearsHandlers.push({ regex, cb });
    }),
    on: vi.fn((event, cb) => {
      if (!eventListeners[event]) eventListeners[event] = [];
      eventListeners[event].push(cb);
    }),
    // Simulasi pesan masuk dari Telegram user/admin (ctx shape v2)
    async simulateIncomingText(chatId, text) {
      const ctx = { chat: { id: chatId }, message: { chat: { id: chatId }, text }, match: null };
      for (const { regex, cb } of hearsHandlers) {
        const match = regex.exec(text);
        if (match) {
          ctx.match = match;
          await cb(ctx);
        }
      }
      if (eventListeners.message) {
        for (const cb of eventListeners.message) {
          await cb(ctx);
        }
      }
    }
  };
}

describe('Integration Test - Integrasi Telegram Bot & Proses Bisnis Web (Week 14)', () => {
  const originalChatId = process.env.TELEGRAM_CHAT_ID;
  let db;
  let mockBot;

  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    process.env.TELEGRAM_CHAT_ID = '987654321';
    db = installSequelizeStub({ initialFaqs: sampleFaqs });
    mockBot = createMockTelegramBot();
    telegramService.setBotInstanceForTest(mockBot);
  });

  afterEach(async () => {
    await stopBot(mockBot);
    if (db) db.restore();
    telegramService.resetBotInstanceForTest();
    process.env.TELEGRAM_CHAT_ID = originalChatId;
  });

  describe('Notifikasi Otomatis dari Proses Bisnis Web (/api/faq)', () => {
    it('mengirim notifikasi Telegram otomatis setelah POST, PUT, dan DELETE /api/faq berhasil', async () => {
      // 1. CREATE FAQ lewat web/API
      const createRes = await request(app).post('/api/faq').send(validCreateFaqPayload);
      expect(createRes.status).toBe(201);
      const newId = createRes.body.data.id;

      expect(mockBot.sendMessage).toHaveBeenCalledTimes(1);
      expect(mockBot.sendMessage.mock.calls[0][0].chat_id).toBe('987654321');
      expect(mockBot.sendMessage.mock.calls[0][0].text).toContain('FAQ AKADEMIK BARU DITAMBAHKAN');
      expect(mockBot.sendMessage.mock.calls[0][0].text).toContain(`ID FAQ: #${newId}`);

      // 2. UPDATE FAQ lewat web/API
      const updateRes = await request(app).put(`/api/faq/${newId}`).send(validUpdateFaqPayload);
      expect(updateRes.status).toBe(200);
      expect(mockBot.sendMessage).toHaveBeenCalledTimes(2);
      expect(mockBot.sendMessage.mock.calls[1][0].text).toContain('FAQ AKADEMIK DIPERBARUI');

      // 3. DELETE FAQ lewat web/API
      const deleteRes = await request(app).delete(`/api/faq/${newId}`);
      expect(deleteRes.status).toBe(200);
      expect(mockBot.sendMessage).toHaveBeenCalledTimes(3);
      expect(mockBot.sendMessage.mock.calls[2][0].text).toContain('FAQ AKADEMIK DIHAPUS');
    });

    it('proses bisnis web TETAP berhasil (201/200) meskipun pengiriman notifikasi Telegram gagal', async () => {
      mockBot.sendMessage.mockRejectedValue(new Error('ETELEGRAM: 502 Bad Gateway'));

      const createRes = await request(app).post('/api/faq').send(validCreateFaqPayload);
      expect(createRes.status).toBe(201);
      expect(createRes.body.status).toBe('success');
      expect(db.getStore()).toHaveLength(4);

      const newId = createRes.body.data.id;
      const deleteRes = await request(app).delete(`/api/faq/${newId}`);
      expect(deleteRes.status).toBe(200);
      expect(db.getStore()).toHaveLength(3);
    });

    it('tidak mengirim notifikasi Telegram ketika validasi input web gagal (400)', async () => {
      const badRes = await request(app).post('/api/faq').send({ kategori: '', pertanyaan: '', jawaban: '' });
      expect(badRes.status).toBe(400);
      expect(mockBot.sendMessage).not.toHaveBeenCalled();
    });
  });

  describe('Bot Commands & Otorisasi Admin (DRY Shared Service)', () => {
    beforeEach(() => {
      registerAllHandlers(mockBot);
    });

    it('/start menampilkan menu admin untuk TELEGRAM_CHAT_ID dan info terbatas untuk non-admin', async () => {
      await mockBot.simulateIncomingText('987654321', '/start');
      expect(mockBot.sendMessage).toHaveBeenLastCalledWith(
        expect.objectContaining({
          chat_id: '987654321',
          text: expect.stringContaining('Daftar Perintah Admin:')
        })
      );

      await mockBot.simulateIncomingText('111222333', '/start');
      expect(mockBot.sendMessage).toHaveBeenLastCalledWith(
        expect.objectContaining({
          chat_id: '111222333',
          text: expect.stringContaining('Chat ID Anda: 111222333')
        })
      );
    });

    it('/faq dan /cari mengambil data real dari database melalui shared faqService untuk admin', async () => {
      await mockBot.simulateIncomingText('987654321', '/faq');
      const faqReply = mockBot.sendMessage.mock.calls.at(-1)[0].text;
      expect(faqReply).toContain('Total Data: 3 FAQ');
      expect(faqReply).toContain('KRS');

      await mockBot.simulateIncomingText('987654321', '/cari KRS');
      const searchReply = mockBot.sendMessage.mock.calls.at(-1)[0].text;
      expect(searchReply).toContain('HASIL PENCARIAN FAQ: "KRS"');
      expect(searchReply).toContain('KRS');
    });

    it('/tambah dan /hapus memodifikasi data FAQ di database melalui shared faqService untuk admin', async () => {
      await mockBot.simulateIncomingText(
        '987654321',
        '/tambah Beasiswa | Bagaimana cara daftar beasiswa? | Pendaftaran beasiswa dibuka melalui portal kemahasiswaan.'
      );
      const addReply = mockBot.sendMessage.mock.calls.at(-1)[0].text;
      expect(addReply).toContain('FAQ BARU BERHASIL DITAMBAHKAN VIA TELEGRAM');
      expect(addReply).toContain('ID FAQ: #4');
      expect(db.getStore()).toHaveLength(4);

      await mockBot.simulateIncomingText('987654321', '/hapus 4');
      const delReply = mockBot.sendMessage.mock.calls.at(-1)[0].text;
      expect(delReply).toContain('FAQ BERHASIL DIHAPUS VIA TELEGRAM');
      expect(db.getStore()).toHaveLength(3);
    });

    it('/status melaporkan kesehatan sistem, database, FAQ, dan AIML untuk admin', async () => {
      vi.spyOn(sequelize, 'authenticate').mockResolvedValue();

      await mockBot.simulateIncomingText('987654321', '/status');
      const statusReply = mockBot.sendMessage.mock.calls.at(-1)[0].text;
      expect(statusReply).toContain('STATUS SISTEM CHATBOT AKADEMIKA');
      expect(statusReply).toContain('Total FAQ Aktif: 3 data');
      expect(statusReply).toContain('Mode Telegram: Long Polling');
    });

    it('menolak pengguna non-admin pada seluruh command administratif (/faq, /cari, /tambah, /hapus, /status)', async () => {
      const nonAdminId = '777888999';
      const adminCommands = [
        '/faq',
        '/cari KRS',
        '/tambah KRS | Tes? | Jawaban tes.',
        '/hapus 1',
        '/status'
      ];

      for (const cmd of adminCommands) {
        await mockBot.simulateIncomingText(nonAdminId, cmd);
        expect(mockBot.sendMessage).toHaveBeenLastCalledWith(
          expect.objectContaining({
            chat_id: nonAdminId,
            text: expect.stringContaining('Akses ditolak')
          })
        );
      }

      // Pastikan database tidak termodifikasi oleh non-admin
      expect(db.getStore()).toHaveLength(3);
    });

    it('membalas dengan pesan panduan saat command tidak dikenali', async () => {
      await mockBot.simulateIncomingText('987654321', '/unknowncmd');
      expect(mockBot.sendMessage).toHaveBeenLastCalledWith(
        expect.objectContaining({
          chat_id: '987654321',
          text: expect.stringContaining('tidak dikenali')
        })
      );
    });
  });

  describe('Manajemen Long Polling Singleton', () => {
    it('startBot() hanya memulai satu proses polling aktif dan stopBot() menghentikannya dengan bersih', async () => {
      const firstStart = startBot(mockBot);
      const secondStart = startBot(mockBot);

      expect(firstStart).toBe(true);
      expect(secondStart).toBe(false);
      expect(mockBot.startPolling).toHaveBeenCalledTimes(1);
      expect(getBotState().isBotStarted).toBe(true);

      const stopped = await stopBot(mockBot);
      expect(stopped).toBe(true);
      expect(mockBot.stop).toHaveBeenCalledTimes(1);
      expect(getBotState().isBotStarted).toBe(false);
    });
  });
});
