const request = require('supertest');
const app = require('../../app');
const geminiConfig = require('../../config/gemini');
const { installSequelizeStub } = require('../setup/stubDb');
const { validateChatApiResponse } = require('../setup/responseValidator');
const { sampleFaqs } = require('../fixtures/faqs');

describe('Integration Test - Week 13 AI Evaluation (Error Handling & Token Usage)', () => {
  let db;
  let originalApiKey;
  let originalSimQuota;

  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    originalApiKey = process.env.GEMINI_API_KEY;
    originalSimQuota = process.env.GEMINI_SIMULATE_QUOTA_EXCEEDED;
    db = installSequelizeStub({ initialFaqs: sampleFaqs });
  });

  afterEach(() => {
    if (originalApiKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = originalApiKey;
    }
    if (originalSimQuota === undefined) {
      delete process.env.GEMINI_SIMULATE_QUOTA_EXCEEDED;
    } else {
      process.env.GEMINI_SIMULATE_QUOTA_EXCEEDED = originalSimQuota;
    }
    if (db) db.restore();
  });

  it('mengembalikan 503 (bukan respons AI palsu) apabila GEMINI_API_KEY kosong', async () => {
    process.env.GEMINI_API_KEY = '';

    const res = await request(app)
      .post('/api/chat')
      .send({ message: 'Berapa batas maksimal SKS dalam satu semester?' });

    expect(res.status).toBe(503);
    expect(validateChatApiResponse(res.body, res.status)).toEqual([]);
    expect(res.body.success).toBe(false);
    expect(res.body.errorCode).toBe('AI_CONFIG_MISSING');
    expect(res.body.message).toMatch(/GEMINI_API_KEY belum disetel/i);
  });

  it('mengembalikan 429 (bukan respons AI palsu) apabila kuota/token Gemini API habis (RESOURCE_EXHAUSTED)', async () => {
    process.env.GEMINI_API_KEY = geminiConfig.apiKey || 'test-key-for-mock';
    vi.spyOn(geminiConfig.genAI, 'getGenerativeModel').mockReturnValue({
      generateContent: vi.fn().mockRejectedValue(
        Object.assign(
          new Error('[429 Too Many Requests] You exceeded your current quota. RESOURCE_EXHAUSTED'),
          { status: 429 }
        )
      )
    });

    const res = await request(app)
      .post('/api/chat')
      .send({ message: 'Berapa minimal kehadiran agar bisa ikut UAS?' });

    expect(res.status).toBe(429);
    expect(validateChatApiResponse(res.body, res.status)).toEqual([]);
    expect(res.body.success).toBe(false);
    expect(res.body.errorCode).toBe('AI_QUOTA_EXCEEDED');
    expect(res.body.message).toMatch(/kuota atau batas penggunaan token/i);
  });

  it('menyertakan usageMetadata token (promptTokenCount, candidatesTokenCount, totalTokenCount) saat tersedia dari Gemini', async () => {
    process.env.GEMINI_API_KEY = geminiConfig.apiKey || 'test-key-for-mock';
    vi.spyOn(geminiConfig.genAI, 'getGenerativeModel').mockReturnValue({
      generateContent: vi.fn().mockResolvedValue({
        response: {
          text: () => 'Minimal kehadiran UAS adalah 75%.',
          usageMetadata: {
            promptTokenCount: 412,
            candidatesTokenCount: 28,
            totalTokenCount: 440
          }
        }
      })
    });

    const res = await request(app)
      .post('/api/chat')
      .send({ message: 'Berapa minimal kehadiran untuk UAS?' });

    expect(res.status).toBe(200);
    expect(validateChatApiResponse(res.body, res.status)).toEqual([]);
    expect(res.body.success).toBe(true);
    expect(res.body.data.usage).toEqual({
      promptTokenCount: 412,
      candidatesTokenCount: 28,
      totalTokenCount: 440
    });
  });
});
