const request = require('supertest');
const app = require('../../app');
const geminiConfig = require('../../config/gemini');
const geminiService = require('../../services/gemini.service');
const { installSequelizeStub } = require('../setup/stubDb');
const { validateChatApiResponse } = require('../setup/responseValidator');
const { sampleFaqs } = require('../fixtures/faqs');
const { chatScenarios } = require('../fixtures/chatScenarios');

describe('Integration Test - Hybrid Chat AI Pipeline (POST /api/chat)', () => {
  let db;

  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    db = installSequelizeStub({ initialFaqs: sampleFaqs });
  });

  afterEach(() => {
    if (db) db.restore();
  });

  describe('Eksekusi Test Scenario Positif & Negatif (TS-01 s.d. TS-09)', () => {
    for (const sc of chatScenarios) {
      it(`${sc.id} (${sc.jenis}): ${sc.judul}`, async () => {
        let geminiSpy = null;
        let sdkSpy = null;

        if (sc.useRealGeminiService) {
          sdkSpy = vi.spyOn(geminiConfig.genAI, 'getGenerativeModel');
        } else {
          geminiSpy = vi
            .spyOn(geminiService, 'generateReply')
            .mockResolvedValue(sc.mockGeminiReply || 'Mock reply');
        }

        const res = await request(app)
          .post('/api/chat')
          .send(sc.body);

        expect(res.status).toBe(sc.expected.status);
        expect(res.headers['content-type']).toMatch(/application\/json/);
        expect(validateChatApiResponse(res.body, res.status)).toEqual([]);
        expect(res.body.success).toBe(sc.expected.success);

        if (sc.expected.success) {
          expect(res.body.data.source).toBe(sc.expected.source);
          expect(res.body.data.reply).toMatch(sc.expected.replyPattern);
        } else {
          expect(res.body.message).toMatch(sc.expected.messagePattern);
        }

        if (geminiSpy) {
          if (sc.expected.geminiCalled) {
            expect(geminiSpy).toHaveBeenCalledTimes(1);
          } else {
            expect(geminiSpy).not.toHaveBeenCalled();
          }
        }

        if (sdkSpy) {
          expect(sdkSpy).not.toHaveBeenCalled();
        }
      });
    }
  });

  describe('Integrasi Penuh Route -> Middleware -> Controller -> Gemini Service -> Sequelize DB', () => {
    it('mengambil konteks FAQ dari Sequelize dan menyisipkannya ke systemInstruction Gemini SDK', async () => {
      let capturedSystemInstruction = '';
      vi.spyOn(geminiConfig.genAI, 'getGenerativeModel').mockImplementation(({ systemInstruction }) => {
        capturedSystemInstruction = systemInstruction;
        return {
          generateContent: vi.fn().mockResolvedValue({
            response: {
              text: () => 'Sesuai data resmi, syarat minimal kehadiran UAS adalah 75%.'
            }
          })
        };
      });

      const res = await request(app)
        .post('/api/chat')
        .send({ message: '  Berapa minimal kehadiran agar bisa ikut UAS?  ' });

      expect(res.status).toBe(200);
      expect(validateChatApiResponse(res.body, res.status)).toEqual([]);
      expect(res.body.data.source).toBe('gemini');
      expect(res.body.data.reply).toContain('75%');

      // Verifikasi Sequelize dipanggil untuk mengambil konteks FAQ
      expect(db.calls.some((c) => c.operation === 'findAll')).toBe(true);
      expect(capturedSystemInstruction).toContain('Syarat minimal kehadiran mahasiswa untuk berhak mengikuti UAS adalah 75%');
    });

    it('mengembalikan 500 JSON apabila terjadi kegagalan tak terduga di layer service', async () => {
      vi.spyOn(geminiService, 'generateReply').mockRejectedValue(new Error('Fatal AI pipeline error'));

      const res = await request(app)
        .post('/api/chat')
        .send({ message: 'Pertanyaan akademik yang memicu error server' });

      expect(res.status).toBe(500);
      expect(validateChatApiResponse(res.body, res.status)).toEqual([]);
      expect(res.body.error).toBe('Fatal AI pipeline error');
    });
  });
});
