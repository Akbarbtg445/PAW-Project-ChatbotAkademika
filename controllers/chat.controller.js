/**
 * Chat Controller
 * Mengatur request pesan pengguna dan menghasilkan response dari AI Assistant
 * Mengimplementasikan arsitektur Hybrid:
 * 1. Layer 1: Evaluasi pola aturan AIML (Pattern Matching) sesuai PRD
 * 2. Layer 2: Fallback ke Generative AI Google Gemini dengan Context Grounding PostgreSQL
 * Endpoint: POST /api/chat
 */

const aimlService = require('../services/aiml.service');
const geminiService = require('../services/gemini.service');

const chatController = {
  /**
   * Menangani request chat dari pengguna melalui pipeline Hybrid AI (AIML Layer 1 -> Gemini Layer 2).
   * @async
   * @param {import('express').Request} req - Express request object berisi `{ message: string }`.
   * @param {import('express').Response} res - Express response object.
   * @returns {Promise<import('express').Response>} Respons JSON berisi `reply`, `source`, dan `usage` (jika tersedia).
   */
  handleChat: async (req, res) => {
    try {
      const { message } = req.body;

      // 1. Layer 1 (AIML Pattern Matching Engine)
      const aimlReply = aimlService.findMatch(message);
      if (aimlReply) {
        return res.status(200).json({
          success: true,
          data: {
            reply: aimlReply,
            source: 'aiml'
          }
        });
      }

      // 2. Layer 2 (Generative AI: Google Gemini + PostgreSQL Context Grounding)
      if (typeof geminiService.clearLastCallMeta === 'function') {
        geminiService.clearLastCallMeta();
      }
      const reply = await geminiService.generateReply(message);
      const meta = typeof geminiService.getLastCallMeta === 'function'
        ? geminiService.getLastCallMeta()
        : null;

      // Jika terjadi kegagalan konfigurasi API key atau kuota habis, kirim status error (bukan respons AI palsu)
      if (meta && meta.isError) {
        return res.status(meta.httpStatus || 503).json({
          success: false,
          errorCode: meta.errorCode || 'AI_ERROR',
          message: reply
        });
      }

      const responseData = {
        reply,
        source: 'gemini'
      };

      if (meta && meta.usage) {
        responseData.model = meta.model;
        responseData.usage = meta.usage;
      }

      return res.status(200).json({
        success: true,
        data: responseData
      });
    } catch (error) {
      console.error('[CHAT CONTROLLER ERROR]:', error.message);
      return res.status(500).json({
        success: false,
        message: 'Terjadi kesalahan pada server saat memproses permintaan AI Assistant.',
        error: error.message
      });
    }
  }
};

module.exports = chatController;
