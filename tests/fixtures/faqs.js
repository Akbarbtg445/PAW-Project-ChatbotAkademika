/**
 * Fixture Data FAQ Akademik
 * Menyediakan data sampel konsisten untuk unit testing dan integration testing.
 */

const sampleFaqs = [
  {
    id: 1,
    kategori: 'KRS',
    pertanyaan: 'Kapan jadwal pengisian KRS semester ganjil dan genap?',
    jawaban: 'Pengisian KRS dilaksanakan pada minggu pertama setiap awal semester melalui portal SIAKAD.',
    created_at: '2026-01-10T08:00:00.000Z'
  },
  {
    id: 2,
    kategori: 'Jadwal Kuliah',
    pertanyaan: 'Apa syarat minimal kehadiran untuk dapat mengikuti Ujian Akhir Semester (UAS)?',
    jawaban: 'Syarat minimal kehadiran mahasiswa untuk berhak mengikuti UAS adalah 75% dari total tatap muka.',
    created_at: '2026-01-11T09:00:00.000Z'
  },
  {
    id: 3,
    kategori: 'Administrasi BAAK',
    pertanyaan: 'Bagaimana prosedur pengajuan surat keterangan mahasiswa aktif?',
    jawaban: 'Pengajuan dapat dilakukan melalui portal SIAKAD menu Layanan Surat atau datang ke Loket BAAK.',
    created_at: '2026-01-12T10:00:00.000Z'
  }
];

const validCreateFaqPayload = {
  kategori: 'Beasiswa',
  pertanyaan: 'Bagaimana cara mendaftar beasiswa KIP-K di kampus?',
  jawaban: 'Pendaftaran beasiswa KIP-K dilakukan melalui portal Kemahasiswaan dengan melampirkan berkas syarat resmi.'
};

const validUpdateFaqPayload = {
  kategori: 'KRS & Perwalian',
  pertanyaan: 'Kapan jadwal pengisian dan revisi KRS semester baru?',
  jawaban: 'Pengisian KRS minggu ke-1 dan revisi KRS minggu ke-2 melalui portal SIAKAD dengan persetujuan DPA.'
};

const invalidFaqPayloads = {
  emptyBody: {},
  missingKategori: {
    pertanyaan: 'Pertanyaan tanpa kategori?',
    jawaban: 'Jawaban ada.'
  },
  missingPertanyaan: {
    kategori: 'KRS',
    jawaban: 'Jawaban ada.'
  },
  missingJawaban: {
    kategori: 'KRS',
    pertanyaan: 'Pertanyaan tanpa jawaban?'
  }
};

module.exports = {
  sampleFaqs,
  validCreateFaqPayload,
  validUpdateFaqPayload,
  invalidFaqPayloads
};
