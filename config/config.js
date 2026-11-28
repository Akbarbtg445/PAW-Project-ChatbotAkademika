/**
 * Konfigurasi Sequelize CLI & Runtime per Environment
 * Digunakan oleh `sequelize-cli` (migrations/seeders) serta `config/database.js`
 */

require('dotenv').config();

const baseConfig = {
  username: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  dialect: 'postgres',
  logging: false,
  pool: {
    max: 5,
    min: 0,
    acquire: 30000,
    idle: 10000
  }
};

module.exports = {
  development: {
    ...baseConfig,
    database: process.env.DB_NAME || 'db_chatbot_akademika'
  },
  test: {
    ...baseConfig,
    database: process.env.DB_NAME_TEST || process.env.DB_NAME || 'db_chatbot_akademika_test'
  },
  production: {
    ...baseConfig,
    database: process.env.DB_NAME || 'db_chatbot_akademika'
  }
};
