/**
 * Sequelize Database Stub (In-Memory)
 * Menggantikan operasi Sequelize Model `Faq` selama pengujian integrasi
 * tanpa memerlukan server PostgreSQL sungguhan.
 * Mencatat setiap pemanggilan ORM (`calls`) agar tes dapat memverifikasi
 * operasi, argumen, dan mencegah eksekusi DB saat validasi gagal.
 */

const Faq = require('../../models/Faq');

function installSequelizeStub({ initialFaqs = [], shouldFail = false, failOnOperation = null } = {}) {
  const original = {
    findAll: Faq.findAll,
    findByPk: Faq.findByPk,
    create: Faq.create
  };

  let store = initialFaqs.map((item) => ({ ...item }));
  let nextId = store.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;
  const calls = [];

  const checkFailure = (operation) => {
    if (shouldFail || (failOnOperation && failOnOperation === operation)) {
      throw new Error(`Koneksi database PostgreSQL gagal pada operasi ${operation} (simulasi)`);
    }
  };

  const wrapRecord = (row) => ({
    ...row,
    get: () => ({ ...row }),
    update: async (payload) => {
      calls.push({ operation: 'update', id: row.id, payload });
      checkFailure('update');
      const idx = store.findIndex((item) => Number(item.id) === Number(row.id));
      if (idx === -1) return null;
      store[idx] = { ...store[idx], ...payload };
      Object.assign(row, store[idx]);
      return wrapRecord(store[idx]);
    },
    destroy: async () => {
      calls.push({ operation: 'destroy', id: row.id });
      checkFailure('destroy');
      store = store.filter((item) => Number(item.id) !== Number(row.id));
      return 1;
    }
  });

  Faq.findAll = async (options = {}) => {
    calls.push({ operation: 'findAll', options });
    checkFailure('findAll');
    const sorted = [...store].sort((a, b) => Number(b.id) - Number(a.id));
    return options.raw ? sorted.map((item) => ({ ...item })) : sorted.map(wrapRecord);
  };

  Faq.findByPk = async (id, options = {}) => {
    calls.push({ operation: 'findByPk', id, options });
    checkFailure('findByPk');
    const found = store.find((item) => Number(item.id) === Number(id));
    if (!found) return null;
    return options.raw ? { ...found } : wrapRecord(found);
  };

  Faq.create = async (payload) => {
    calls.push({ operation: 'create', payload });
    checkFailure('create');
    const created = {
      id: nextId++,
      kategori: payload.kategori,
      pertanyaan: payload.pertanyaan,
      jawaban: payload.jawaban,
      created_at: new Date().toISOString()
    };
    store.push(created);
    return wrapRecord(created);
  };

  return {
    calls,
    getStore: () => store.map((item) => ({ ...item })),
    restore: () => {
      Faq.findAll = original.findAll;
      Faq.findByPk = original.findByPk;
      Faq.create = original.create;
    }
  };
}

module.exports = { installSequelizeStub };
