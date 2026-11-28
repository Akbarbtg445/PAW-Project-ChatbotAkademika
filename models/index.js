/**
 * Sequelize Models Registry
 * Mengumpulkan instance Sequelize dan seluruh model aplikasi secara terpusat.
 */

const { Sequelize } = require('sequelize');
const sequelize = require('../config/database');
const Faq = require('./Faq');
const FaqModel = require('./faqModel');
const ProductModel = require('./productModel');

module.exports = {
  sequelize,
  Sequelize,
  Faq,
  FaqModel,
  ProductModel
};
