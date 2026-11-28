'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface) {
    const now = new Date();
    await queryInterface.bulkInsert('faq_akademik', [
      {
        kategori: 'KRS',
        pertanyaan: 'Kapan jadwal pengisian KRS semester ganjil dan genap?',
        jawaban: 'Pengisian KRS dilaksanakan pada minggu pertama setiap awal semester melalui portal SIAKAD (biasanya minggu pertama September untuk semester ganjil dan minggu pertama Februari untuk semester genap).',
        created_at: now
      },
      {
        kategori: 'KRS',
        pertanyaan: 'Bagaimana alur dan prosedur pengisian KRS?',
        jawaban: 'Alur pengisian KRS: (1) Mahasiswa melunasi tagihan UKT semester berjalan, (2) Login ke portal SIAKAD, (3) Memilih mata kuliah sesuai kuota SKS dan prasyarat kurikulum, (4) Melakukan konsultasi dan persetujuan (approval) dengan Dosen Pembimbing Akademik (DPA).',
        created_at: now
      },
      {
        kategori: 'KRS',
        pertanyaan: 'Berapa batas maksimal SKS yang dapat diambil dalam satu semester?',
        jawaban: 'Batas maksimal pengambilan SKS ditentukan oleh Indeks Prestasi (IP) semester sebelumnya: IP >= 3.00 maksimal 24 SKS, IP 2.50 - 2.99 maksimal 21 SKS, IP 2.00 - 2.49 maksimal 18 SKS, dan IP < 2.00 maksimal 15 SKS.',
        created_at: now
      },
      {
        kategori: 'Jadwal Kuliah',
        pertanyaan: 'Di mana saya bisa melihat jadwal perkuliahan semester berjalan?',
        jawaban: 'Jadwal perkuliahan resmi, ruangan kelas, dan nama dosen pengampu dapat diakses secara langsung melalui menu Jadwal Kuliah pada portal SIAKAD mahasiswa setelah KRS disetujui DPA.',
        created_at: now
      },
      {
        kategori: 'Jadwal Kuliah',
        pertanyaan: 'Apa syarat minimal kehadiran untuk dapat mengikuti Ujian Akhir Semester (UAS)?',
        jawaban: 'Syarat minimal kehadiran mahasiswa untuk berhak mengikuti UAS adalah 75% dari total tatap muka perkuliahan per mata kuliah (minimal 12 dari 16 pertemuan).',
        created_at: now
      },
      {
        kategori: 'Kalender Akademik',
        pertanyaan: 'Kapan periode pelaksanaan UTS dan UAS?',
        jawaban: 'Ujian Tengah Semester (UTS) dilaksanakan pada minggu ke-8 perkuliahan, sedangkan Ujian Akhir Semester (UAS) diselenggarakan pada minggu ke-16 perkuliahan sesuai kalender akademik kampus.',
        created_at: now
      },
      {
        kategori: 'Keuangan & UKT',
        pertanyaan: 'Bagaimana prosedur pengajuan penundaan atau cicilan pembayaran UKT?',
        jawaban: 'Pengajuan dispensasi/cicilan UKT dilakukan maksimal 2 minggu sebelum batas akhir pembayaran dengan mengajukan surat permohonan ke BAAK dan Bagian Keuangan serta melampirkan surat persetujuan orang tua.',
        created_at: now
      },
      {
        kategori: 'Administrasi BAAK',
        pertanyaan: 'Bagaimana prosedur pengajuan surat keterangan mahasiswa aktif?',
        jawaban: 'Pengajuan Surat Keterangan Mahasiswa Aktif dapat dilakukan secara online melalui portal SIAKAD pada menu Layanan Surat atau datang langsung ke Loket Layanan BAAK Gedung Rektorat Lt. 1 dengan membawa KTM yang masih berlaku.',
        created_at: now
      },
      {
        kategori: 'Wisuda',
        pertanyaan: 'Apa saja syarat pendaftaran wisuda dan yudisium?',
        jawaban: 'Syarat pendaftaran wisuda: (1) Telah dinyatakan lulus sidang skripsi/tugas akhir, (2) Menyelesaikan seluruh revisi naskah, (3) Bebas tanggungan perpustakaan dan laboratorium, (4) Memiliki sertifikat TOEFL dengan skor minimal sesuai ketentuan fakultas.',
        created_at: now
      },
      {
        kategori: 'Cuti Akademik',
        pertanyaan: 'Bagaimana syarat dan cara mengajukan cuti akademik?',
        jawaban: 'Cuti akademik dapat diajukan oleh mahasiswa yang telah menempuh minimal 2 semester. Pengajuan dilakukan sebelum semester berjalan dimulai dengan persetujuan DPA, Ketua Program Studi, dan Dekan.',
        created_at: now
      }
    ]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('faq_akademik', null, {});
  }
};
