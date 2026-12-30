const {
  MAX_PG_INT,
  validateFaqIdValue,
  validateAndSanitizeFaqPayload
} = require('../../../utils/faqValidator');

describe('Unit Test - utils/faqValidator (Centralized DRY Validator)', () => {
  describe('validateFaqIdValue()', () => {
    it('menerima ID bilangan bulat positif yang valid', () => {
      expect(validateFaqIdValue('12')).toEqual({ valid: true, value: '12' });
      expect(validateFaqIdValue(7)).toEqual({ valid: true, value: '7' });
      expect(validateFaqIdValue(String(MAX_PG_INT))).toEqual({ valid: true, value: String(MAX_PG_INT) });
    });

    it('menolak ID non-numerik, kosong, negatif, dan payload SQL injection', () => {
      expect(validateFaqIdValue('').valid).toBe(false);
      expect(validateFaqIdValue('abc').valid).toBe(false);
      expect(validateFaqIdValue('-5').valid).toBe(false);
      expect(validateFaqIdValue("' OR '1'='1").valid).toBe(false);
    });

    it('menolak ID 0 atau melebihi batas integer 32-bit PostgreSQL', () => {
      const zeroRes = validateFaqIdValue('0');
      expect(zeroRes.valid).toBe(false);
      expect(zeroRes.message).toMatch(/di luar batas/i);

      const overflowRes = validateFaqIdValue('99999999999999999999');
      expect(overflowRes.valid).toBe(false);
      expect(overflowRes.message).toMatch(/di luar batas/i);
    });
  });

  describe('validateAndSanitizeFaqPayload()', () => {
    it('memvalidasi dan mensanitasi spasi serta tag HTML pada payload valid', () => {
      const res = validateAndSanitizeFaqPayload({
        kategori: '  <b>KRS</b>  ',
        pertanyaan: '  Kapan batas revisi KRS?  ',
        jawaban: '<script>alert(1)</script>Minggu pertama perkuliahan.'
      });

      expect(res.valid).toBe(true);
      expect(res.data).toEqual({
        kategori: 'KRS',
        pertanyaan: 'Kapan batas revisi KRS?',
        jawaban: 'Minggu pertama perkuliahan.'
      });
    });

    it('menolak field kosong/tidak lengkap dan tipe data non-string', () => {
      expect(validateAndSanitizeFaqPayload({ kategori: 'KRS' }).valid).toBe(false);

      const wrongType = validateAndSanitizeFaqPayload({
        kategori: 12345,
        pertanyaan: 'Valid?',
        jawaban: true
      });
      expect(wrongType.valid).toBe(false);
      expect(wrongType.message).toMatch(/string/i);
    });

    it('menolak input yang hanya berisi spasi atau tag HTML serta batas panjang tidak sesuai', () => {
      expect(validateAndSanitizeFaqPayload({
        kategori: '   ',
        pertanyaan: '<b></b>',
        jawaban: '   '
      }).valid).toBe(false);

      expect(validateAndSanitizeFaqPayload({
        kategori: 'A',
        pertanyaan: 'Pertanyaan valid?',
        jawaban: 'Jawaban valid.'
      }).valid).toBe(false);

      expect(validateAndSanitizeFaqPayload({
        kategori: 'K'.repeat(101),
        pertanyaan: 'Pertanyaan valid?',
        jawaban: 'Jawaban valid.'
      }).valid).toBe(false);
    });
  });
});
