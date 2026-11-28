/**
 * Sequelize Model: Faq
 * Memetakan tabel `faq_akademik` pada database PostgreSQL
 */

const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

const Faq = sequelize.define(
  'Faq',
  {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    kategori: {
      type: DataTypes.STRING(100),
      allowNull: false,
      validate: {
        notEmpty: {
          msg: 'Kategori FAQ tidak boleh kosong'
        }
      }
    },
    pertanyaan: {
      type: DataTypes.TEXT,
      allowNull: false,
      validate: {
        notEmpty: {
          msg: 'Pertanyaan FAQ tidak boleh kosong'
        }
      }
    },
    jawaban: {
      type: DataTypes.TEXT,
      allowNull: false,
      validate: {
        notEmpty: {
          msg: 'Jawaban FAQ tidak boleh kosong'
        }
      }
    },
    created_at: {
      type: DataTypes.DATE,
      defaultValue: DataTypes.NOW
    }
  },
  {
    tableName: 'faq_akademik',
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: false
  }
);

module.exports = Faq;
