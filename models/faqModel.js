/**
 * FAQ Data Access Layer (Sequelize ORM)
 * Menyediakan operasi CRUD untuk tabel `faq_akademik` menggunakan model Sequelize `Faq`
 */

const Faq = require('./Faq');

const toPlainObject = (record) => {
  if (!record) return null;
  return typeof record.get === 'function' ? record.get({ plain: true }) : record;
};

const FaqModel = {
  Model: Faq,

  getAll: async () => {
    const rows = await Faq.findAll({
      order: [['id', 'DESC']],
      raw: true
    });
    return rows;
  },

  getById: async (id) => {
    const row = await Faq.findByPk(id, { raw: true });
    return row || null;
  },

  create: async ({ kategori, pertanyaan, jawaban }) => {
    const created = await Faq.create({ kategori, pertanyaan, jawaban });
    return toPlainObject(created);
  },

  update: async (id, { kategori, pertanyaan, jawaban }) => {
    const record = await Faq.findByPk(id);
    if (!record) {
      return null;
    }

    const updated = await record.update({ kategori, pertanyaan, jawaban });
    return toPlainObject(updated);
  },

  delete: async (id) => {
    const record = await Faq.findByPk(id);
    if (!record) {
      return null;
    }

    const plain = toPlainObject(record);
    await record.destroy();
    return plain;
  }
};

module.exports = FaqModel;
