/**
 * Konfigurasi Koneksi Database PostgreSQL menggunakan Sequelize ORM
 * Membaca konfigurasi environment dari `config/config.js`
 */

const { Sequelize } = require('sequelize');
const allConfigs = require('./config');

const env = process.env.NODE_ENV || 'development';
const dbConfig = allConfigs[env] || allConfigs.development;

const sequelize = new Sequelize(
  dbConfig.database,
  dbConfig.username,
  dbConfig.password,
  {
    host: dbConfig.host,
    port: dbConfig.port,
    dialect: dbConfig.dialect,
    logging: dbConfig.logging,
    pool: dbConfig.pool
  }
);

const connectDatabase = async (instance = sequelize) => {
  try {
    await instance.authenticate();
    console.log('Berhasil terhubung ke database PostgreSQL melalui Sequelize');
    return true;
  } catch (err) {
    console.error('Gagal terhubung ke PostgreSQL via Sequelize:', err.message);
    return false;
  }
};

// Hindari koneksi otomatis ke PostgreSQL saat menjalankan automated test
if (env !== 'test') {
  connectDatabase();
}

sequelize.connectDatabase = connectDatabase;

module.exports = sequelize;
