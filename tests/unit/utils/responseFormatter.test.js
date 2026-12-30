const {
  getFormattedTimestamp,
  formatSuccess,
  formatError,
  formatUptime
} = require('../../../utils/responseFormatter');

describe('Unit Test - responseFormatter utility', () => {
  it('getFormattedTimestamp mengembalikan objek dengan format iso dan local yang valid', () => {
    const result = getFormattedTimestamp();

    expect(result).toHaveProperty('iso');
    expect(result).toHaveProperty('local');
    expect(typeof result.iso).toBe('string');
    expect(typeof result.local).toBe('string');
    expect(Number.isNaN(Date.parse(result.iso))).toBe(false);
    expect(result.local.length).toBeGreaterThan(0);
  });

  it('formatSuccess mengembalikan struktur respons sukses standar dengan data', () => {
    const payload = { id: 1, kategori: 'KRS' };
    const result = formatSuccess('Berhasil mengambil data', payload);

    expect(result.status).toBe('success');
    expect(result.message).toBe('Berhasil mengambil data');
    expect(result.data).toEqual(payload);
    expect(Number.isNaN(Date.parse(result.timestamp))).toBe(false);
  });

  it('formatSuccess menetapkan data default menjadi null jika tidak diberikan', () => {
    const result = formatSuccess('Operasi selesai');

    expect(result.status).toBe('success');
    expect(result.data).toBeNull();
  });

  it('formatError mengembalikan struktur respons error standar dengan details', () => {
    const details = ['Field kategori wajib diisi'];
    const result = formatError('Validasi gagal', details);

    expect(result.status).toBe('error');
    expect(result.message).toBe('Validasi gagal');
    expect(result.details).toEqual(details);
    expect(Number.isNaN(Date.parse(result.timestamp))).toBe(false);
  });

  it('formatError menetapkan details default menjadi null jika tidak diberikan', () => {
    const result = formatError('Terjadi kesalahan server');

    expect(result.status).toBe('error');
    expect(result.details).toBeNull();
  });

  it('formatUptime memformat durasi detik ke format Xj Ym Zs dengan aman', () => {
    expect(formatUptime(0)).toBe('0j 0m 0s');
    expect(formatUptime(3665)).toBe('1j 1m 5s');
    expect(formatUptime(-10)).toBe('0j 0m 0s');
    expect(formatUptime(NaN)).toBe('0j 0m 0s');
  });
});
