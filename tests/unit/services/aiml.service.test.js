const fs = require('fs');
const aimlService = require('../../../services/aiml.service');

describe('Unit Test - AimlService (Rule-Based Pattern Matching Engine)', () => {
  it('memuat basis aturan AIML dari akademik.aiml dengan jumlah rule > 0', () => {
    expect(aimlService.getRuleCount()).toBeGreaterThan(10);
  });

  it('compilePattern() menandai exact match dan wildcard dengan benar', () => {
    const exact = aimlService.compilePattern('HALO');
    const wildcardStar = aimlService.compilePattern('* ALUR KRS *');
    const wildcardUnderscore = aimlService.compilePattern('_ BAAK _');

    expect(exact.isExact).toBe(true);
    expect(exact.regex.test('halo')).toBe(true);
    expect(exact.regex.test('halo dunia')).toBe(false);

    expect(wildcardStar.isExact).toBe(false);
    expect(wildcardStar.regex.test('tolong jelaskan alur krs semester baru')).toBe(true);

    expect(wildcardUnderscore.isExact).toBe(false);
    expect(wildcardUnderscore.regex.test('dimana kantor baak kampus')).toBe(true);
  });

  it('findMatch() mencocokkan sapaan exact match secara case-insensitive dan mengabaikan tanda baca akhir', () => {
    const reply1 = aimlService.findMatch('Halo');
    const reply2 = aimlService.findMatch('  halo!!!  ');

    expect(reply1).toMatch(/Chatbot Akademika/i);
    expect(reply2).toBe(reply1);
  });

  it('findMatch() mencocokkan pola wildcard dan men-decode entitas XML (&amp;)', () => {
    const krsReply = aimlService.findMatch('Bagaimana alur krs mahasiswa baru?');
    const yudisiumReply = aimlService.findMatch('Apa syarat pendaftaran yudisium?');

    expect(krsReply).toMatch(/Alur pengisian KRS/i);
    expect(yudisiumReply).toMatch(/perpustakaan & keuangan/i);
    expect(yudisiumReply).not.toContain('&amp;');
  });

  it('findMatch() mengembalikan null untuk input kosong, non-string, atau pertanyaan tidak cocok', () => {
    expect(aimlService.findMatch('')).toBeNull();
    expect(aimlService.findMatch(null)).toBeNull();
    expect(aimlService.findMatch(12345)).toBeNull();
    expect(aimlService.findMatch('Siapa rektor universitas tahun 2030?')).toBeNull();
  });

  it('loadAiml() menangani kondisi file tidak ditemukan dan error pembacaan dengan aman', () => {
    const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const originalRules = [...aimlService.rules];

    // Kondisi file tidak ada
    const existsSpy = vi.spyOn(fs, 'existsSync').mockReturnValueOnce(false);
    aimlService.loadAiml();
    expect(warnSpy).toHaveBeenCalled();
    existsSpy.mockRestore();

    // Kondisi fs.readFileSync gagal
    vi.spyOn(fs, 'existsSync').mockReturnValueOnce(true);
    const readSpy = vi.spyOn(fs, 'readFileSync').mockImplementationOnce(() => {
      throw new Error('Disk read failure');
    });
    aimlService.loadAiml();
    expect(errorSpy).toHaveBeenCalled();
    readSpy.mockRestore();

    // Kembalikan state rules agar tidak mempengaruhi test lain
    aimlService.rules = originalRules;
  });
});
