const chatController = require('../../../controllers/chat.controller');
const aimlService = require('../../../services/aiml.service');
const geminiService = require('../../../services/gemini.service');

const createMockRes = () => {
  const res = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res;
};

describe('Unit Test - chatController (Hybrid AIML + Gemini)', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('mengembalikan jawaban dari Layer 1 (AIML) dan tidak memanggil Gemini jika pola cocok', async () => {
    vi.spyOn(aimlService, 'findMatch').mockReturnValue('Halo dari AIML!');
    const geminiSpy = vi.spyOn(geminiService, 'generateReply');
    const res = createMockRes();

    await chatController.handleChat({ body: { message: 'Halo' } }, res);

    expect(aimlService.findMatch).toHaveBeenCalledWith('Halo');
    expect(geminiSpy).not.toHaveBeenCalled();
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      data: {
        reply: 'Halo dari AIML!',
        source: 'aiml'
      }
    });
  });

  it('melakukan fallback ke Layer 2 (Gemini) jika pola AIML tidak cocok', async () => {
    vi.spyOn(aimlService, 'findMatch').mockReturnValue(null);
    vi.spyOn(geminiService, 'generateReply').mockResolvedValue('Jawaban dari Gemini');
    const res = createMockRes();

    await chatController.handleChat({ body: { message: 'Syarat kehadiran UAS?' } }, res);

    expect(geminiService.generateReply).toHaveBeenCalledWith('Syarat kehadiran UAS?');
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.json).toHaveBeenCalledWith({
      success: true,
      data: {
        reply: 'Jawaban dari Gemini',
        source: 'gemini'
      }
    });
  });

  it('mengembalikan 500 apabila terjadi error tak terduga saat memproses chat', async () => {
    vi.spyOn(aimlService, 'findMatch').mockReturnValue(null);
    vi.spyOn(geminiService, 'generateReply').mockRejectedValue(new Error('Unexpected crash'));
    const res = createMockRes();

    await chatController.handleChat({ body: { message: 'Pertanyaan error' } }, res);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      message: 'Terjadi kesalahan pada server saat memproses permintaan AI Assistant.',
      error: 'Unexpected crash'
    });
  });
});
