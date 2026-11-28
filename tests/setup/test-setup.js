/**
 * Global Test Setup (Vitest)
 * Menyiapkan environment pengujian terisolasi agar tidak mengganggu database produksi
 * maupun menggunakan kuota Google Gemini API sungguhan.
 */

process.env.NODE_ENV = 'test';
process.env.PORT = '0';
process.env.DOTENV_CONFIG_QUIET = 'true';
process.env.GEMINI_API_KEY = 'test-gemini-api-key';
process.env.GEMINI_MODEL = 'gemini-test-model';
