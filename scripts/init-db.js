/**
 * Database Initialization Script (Sequelize ORM)
 * Mensinkronkan model `Faq` ke tabel `faq_akademik` di PostgreSQL dan mengisi seed data awal.
 * Jalankan: npm run db:init
 */

require('dotenv').config();
const sequelize = require('../config/database');
const Faq = require('../models/Faq');

const initialFaqs = [
  {
    kategori: 'KRS',
    pertanyaan: 'Kapan jadwal pengisian KRS semester ganjil dan genap?',
    jawaban: 'Pengisian KRS dilaksanakan pada minggu pertama setiap awal semester melalui portal SIAKAD (biasanya minggu pertama September untuk semester ganjil dan minggu pertama Februari untuk semester genap).'
  },
  {
    kategori: 'KRS',
    pertanyaan: 'Bagaimana alur dan prosedur pengisian KRS?',
    jawaban: 'Alur pengisian KRS: (1) Mahasiswa melunasi tagihan UKT semester berjalan, (2) Login ke portal SIAKAD, (3) Memilih mata kuliah sesuai kuota SKS dan prasyarat kurikulum, (4) Melakukan konsultasi dan persetujuan (approval) dengan Dosen Pembimbing Akademik (DPA).'
  },
  {
    kategori: 'KRS',
    pertanyaan: 'Berapa batas maksimal SKS yang dapat diambil dalam satu semester?',
    jawaban: 'Batas maksimal pengambilan SKS ditentukan oleh Indeks Prestasi (IP) semester sebelumnya: IP >= 3.00 maksimal 24 SKS, IP 2.50 - 2.99 maksimal 21 SKS, IP 2.00 - 2.49 maksimal 18 SKS, dan IP < 2.00 maksimal 15 SKS.'
  },
  {
    kategori: 'Jadwal Kuliah',
    pertanyaan: 'Di mana saya bisa melihat jadwal perkuliahan semester berjalan?',
    jawaban: 'Jadwal perkuliahan resmi, ruangan kelas, dan nama dosen pengampu dapat diakses secara langsung melalui menu Jadwal Kuliah pada portal SIAKAD mahasiswa setelah KRS disetujui DPA.'
  },
  {
    kategori: 'Jadwal Kuliah',
    pertanyaan: 'Apa syarat minimal kehadiran untuk dapat mengikuti Ujian Akhir Semester (UAS)?',
    jawaban: 'Syarat minimal kehadiran mahasiswa untuk berhak mengikuti UAS adalah 75% dari total tatap muka perkuliahan per mata kuliah (minimal 12 dari 16 pertemuan).'
  },
  {
    kategori: 'Kalender Akademik',
    pertanyaan: 'Kapan periode pelaksanaan UTS dan UAS?',
    jawaban: 'Ujian Tengah Semester (UTS) dilaksanakan pada minggu ke-8 perkuliahan, sedangkan Ujian Akhir Semester (UAS) diselenggarakan pada minggu ke-16 perkuliahan sesuai kalender akademik kampus.'
  },
  {
    kategori: 'Keuangan & UKT',
    pertanyaan: 'Bagaimana prosedur pengajuan penundaan atau cicilan pembayaran UKT?',
    jawaban: 'Pengajuan dispensasi/cicilan UKT dilakukan maksimal 2 minggu sebelum batas akhir pembayaran dengan mengajukan surat permohonan ke BAAK dan Bagian Keuangan serta melampirkan surat persetujuan orang tua.'
  },
  {
    kategori: 'Administrasi BAAK',
    pertanyaan: 'Bagaimana prosedur pengajuan surat keterangan mahasiswa aktif?',
    jawaban: 'Pengajuan Surat Keterangan Mahasiswa Aktif dapat dilakukan secara online melalui portal SIAKAD pada menu Layanan Surat atau datang langsung ke Loket Layanan BAAK Gedung Rektorat Lt. 1 dengan membawa KTM yang masih berlaku.'
  },
  {
    kategori: 'Wisuda',
    pertanyaan: 'Apa saja syarat pendaftaran wisuda dan yudisium?',
    jawaban: 'Syarat pendaftaran wisuda: (1) Telah dinyatakan lulus sidang skripsi/tugas akhir, (2) Menyelesaikan seluruh revisi naskah, (3) Bebas tanggungan perpustakaan dan laboratorium, (4) Memiliki sertifikat TOEFL dengan skor minimal sesuai ketentuan fakultas.'
  },
  {
    kategori: 'Cuti Akademik',
    pertanyaan: 'Bagaimana syarat dan cara mengajukan cuti akademik?',
    jawaban: 'Cuti akademik dapat diajukan oleh mahasiswa yang telah menempuh minimal 2 semester. Pengajuan dilakukan sebelum semester berjalan dimulai dengan persetujuan DPA, Ketua Program Studi, dan Dekan.'
  }
];

async function initializeDatabase() {
  console.log('🔄 Menghubungkan ke PostgreSQL via Sequelize...');
  console.log(`   Host: ${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || 5432}`);
  console.log(`   Database: ${process.env.DB_NAME || 'db_chatbot_akademika'}`);
  console.log(`   User: ${process.env.DB_USER || 'postgres'}`);

  try {
    await sequelize.authenticate();
    console.log('✅ Terhubung ke database PostgreSQL melalui Sequelize.');

    console.log('🔨 Mensinkronkan tabel "faq_akademik"...');
    await Faq.sync();
    console.log('✅ Tabel "faq_akademik" siap.');

    const totalData = await Faq.count();

    if (totalData === 0) {
      console.log('🌱 Mengisi data awal (seed data) via Sequelize...');
      await Faq.bulkCreate(initialFaqs);
      console.log(`✅ Berhasil menambahkan ${initialFaqs.length} data pengetahuan awal ke database!`);
    } else {
      console.log(`ℹ️  Tabel "faq_akademik" sudah memiliki ${totalData} data. Tidak melakukan re-seed.`);
    }

    await sequelize.close();
    console.log('🎉 Inisialisasi database PostgreSQL (Sequelize) selesai dengan sukses!');
  } catch (error) {
    console.error('❌ Gagal menginisialisasi database:');
    console.error('   Pesan error:', error.message);
    console.log('\n💡 Tips Penyelesaian:');
    console.log('   1. Pastikan PostgreSQL service sudah berjalan.');
    console.log('   2. Pastikan database "db_chatbot_akademika" sudah dibuat di pgAdmin.');
    console.log('   3. Pastikan DB_PASSWORD di file .env sudah sesuai dengan password PostgreSQL Anda.');
    process.exit(1);
  }
}

initializeDatabase();
