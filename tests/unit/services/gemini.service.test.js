const geminiConfig = require('../../../config/gemini');
const geminiService = require('../../../services/gemini.service');
const FaqModel = require('../../../models/faqModel');
const { sampleFaqs } = require('../../fixtures/faqs');

describe('Unit Test - geminiService (Context Grounding & AI Guardrails)', () => {
  beforeEach(() => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  describe('getKnowledgeContext()', () => {
    it('memformat data FAQ dari Sequelize menjadi teks basis pengetahuan terstruktur', async () => {
      vi.spyOn(FaqModel, 'getAll').mockResolvedValue(sampleFaqs);

      const { contextText, rawFaqs } = await geminiService.getKnowledgeContext();

      expect(rawFaqs).toHaveLength(3);
      expect(contextText).toContain('[Data 1]');
      expect(contextText).toContain('Kategori: KRS');
      expect(contextText).toContain('Syarat minimal kehadiran');
    });

    it('mengembalikan konteks fallback jika database FAQ kosong', async () => {
      vi.spyOn(FaqModel, 'getAll').mockResolvedValue([]);

      const { contextText, rawFaqs } = await geminiService.getKnowledgeContext();

      expect(rawFaqs).toEqual([]);
      expect(contextText).toMatch(/belum ada data FAQ khusus/i);
    });

    it('menangani error database dengan aman dan mengembalikan catatan fallback', async () => {
      vi.spyOn(FaqModel, 'getAll').mockRejectedValue(new Error('DB timeout'));

      const { contextText, rawFaqs } = await geminiService.getKnowledgeContext();

      expect(rawFaqs).toEqual([]);
      expect(contextText).toMatch(/Koneksi database sedang tidak stabil/i);
    });
  });

  describe('buildSystemInstruction()', () => {
    it('menyusun system instruction dengan context grounding dan aturan guardrail', () => {
      const instruction = geminiService.buildSystemInstruction('DATA FAQ CONTOH');

      expect(instruction).toContain('Chatbot Akademika');
      expect(instruction).toContain('DATA FAQ CONTOH');
      expect(instruction).toContain('ANTI-HALUSINASI');
      expect(instruction).toContain('PROMPT INJECTION');
    });
  });

  describe('generateReply()', () => {
    it('menolak pertanyaan di luar domain akademik lewat backend guardrail tanpa memanggil SDK Gemini', async () => {
      const sdkSpy = vi.spyOn(geminiConfig.genAI, 'getGenerativeModel');
      const dbSpy = vi.spyOn(FaqModel, 'getAll');

      const codeReply = await geminiService.generateReply('Buatkan saya kode program game ular');
      const recipeReply = await geminiService.generateReply('Bagaimana resep makanan rendang?');
      const zodiacReply = await geminiService.generateReply('Cek ramalan zodiak minggu ini');
      const lyricsReply = await geminiService.generateReply('Cari lirik lagu dan chord gitar pop');

      expect(codeReply).toMatch(/pembuatan kode program atau game/i);
      expect(recipeReply).toMatch(/resep masakan dan kuliner/i);
      expect(zodiacReply).toMatch(/ramalan dan astrologi/i);
      expect(lyricsReply).toMatch(/lirik atau chord musik/i);
      expect(sdkSpy).not.toHaveBeenCalled();
      expect(dbSpy).not.toHaveBeenCalled();
    });

    it('mengembalikan jawaban dari model Gemini utama saat berhasil', async () => {
      vi.spyOn(FaqModel, 'getAll').mockResolvedValue(sampleFaqs);
      vi.spyOn(geminiConfig.genAI, 'getGenerativeModel').mockReturnValue({
        generateContent: vi.fn().mockResolvedValue({
          response: { text: () => '  Minimal kehadiran untuk mengikuti UAS adalah 75%.  ' }
        })
      });

      const reply = await geminiService.generateReply('Berapa syarat kehadiran UAS?');

      expect(reply).toBe('Minimal kehadiran untuk mengikuti UAS adalah 75%.');
      expect(geminiConfig.genAI.getGenerativeModel).toHaveBeenCalledTimes(1);
    });

    it('melakukan multi-model fallback apabila model pertama gagal (misalnya 503 overload)', async () => {
      vi.spyOn(FaqModel, 'getAll').mockResolvedValue(sampleFaqs);
      const getModelSpy = vi
        .spyOn(geminiConfig.genAI, 'getGenerativeModel')
        .mockReturnValueOnce({
          generateContent: vi.fn().mockRejectedValue(Object.assign(new Error('Service Unavailable'), { status: 503 }))
        })
        .mockReturnValueOnce({
          generateContent: vi.fn().mockResolvedValue({
            response: { text: () => 'Jawaban dari model cadangan Gemini.' }
          })
        });

      const reply = await geminiService.generateReply('Bagaimana prosedur surat aktif kuliah?');

      expect(reply).toBe('Jawaban dari model cadangan Gemini.');
      expect(getModelSpy).toHaveBeenCalledTimes(2);
    });

    it('menggunakan Database Grounding Fallback dari FAQ apabila semua model Gemini gagal', async () => {
      vi.spyOn(FaqModel, 'getAll').mockResolvedValue(sampleFaqs);
      vi.spyOn(geminiConfig.genAI, 'getGenerativeModel').mockReturnValue({
        generateContent: vi.fn().mockRejectedValue(new Error('503 Overloaded'))
      });

      const reply = await geminiService.generateReply('Berapa minimal kehadiran untuk ujian UAS?');

      expect(reply).toContain('Jadwal Kuliah');
      expect(reply).toContain('75%');
      expect(reply).toMatch(/basis data BAAK kampus/i);
    });

    it('mengembalikan pesan API Key tidak valid jika semua model gagal karena API_KEY_INVALID dan tidak ada FAQ cocok', async () => {
      vi.spyOn(FaqModel, 'getAll').mockResolvedValue([]);
      vi.spyOn(geminiConfig.genAI, 'getGenerativeModel').mockReturnValue({
        generateContent: vi.fn().mockRejectedValue(new Error('API_KEY_INVALID'))
      });

      const reply = await geminiService.generateReply('Info jadwal wisuda gelombang 3?');

      expect(reply).toMatch(/API Key Gemini yang dikonfigurasikan tidak valid/i);
    });

    it('mengembalikan pesan high traffic yang sopan jika semua model gagal dan tidak ada FAQ cocok', async () => {
      vi.spyOn(FaqModel, 'getAll').mockResolvedValue([]);
      vi.spyOn(geminiConfig.genAI, 'getGenerativeModel').mockReturnValue({
        generateContent: vi.fn().mockRejectedValue(new Error('429 Too Many Requests'))
      });

      const reply = await geminiService.generateReply('Info beasiswa pertukaran pelajar?');

      expect(reply).toMatch(/kepadatan lalu lintas \(high traffic\)/i);
    });

    it('mengembalikan pesan peringatan konfigurasi jika GEMINI_API_KEY belum disetel', async () => {
      const prevKey = process.env.GEMINI_API_KEY;
      process.env.GEMINI_API_KEY = '';

      const geminiConfigPath = require.resolve('../../../config/gemini');
      const geminiServicePath = require.resolve('../../../services/gemini.service');
      const cachedConfig = require.cache[geminiConfigPath];
      const cachedService = require.cache[geminiServicePath];

      delete require.cache[geminiConfigPath];
      delete require.cache[geminiServicePath];

      try {
        const freshGeminiService = require('../../../services/gemini.service');
        const reply = await freshGeminiService.generateReply('Kapan jadwal libur semester?');
        expect(reply).toMatch(/GEMINI_API_KEY belum disetel/i);
      } finally {
        process.env.GEMINI_API_KEY = prevKey;
        require.cache[geminiConfigPath] = cachedConfig;
        require.cache[geminiServicePath] = cachedService;
      }
    });
  });
});
