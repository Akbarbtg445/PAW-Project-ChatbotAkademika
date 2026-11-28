const ProductModel = require('../../../models/productModel');

describe('Unit Test - ProductModel', () => {
  it('getAll() mengembalikan seluruh daftar modul layanan akademik', () => {
    const products = ProductModel.getAll();

    expect(Array.isArray(products)).toBe(true);
    expect(products).toHaveLength(6);
    expect(products[0]).toHaveProperty('id', 1);
    expect(products[0]).toHaveProperty('nama');
    expect(products[0]).toHaveProperty('kategori');
  });

  it('getById() mengembalikan modul yang sesuai baik untuk input angka maupun string numerik', () => {
    const byNumber = ProductModel.getById(1);
    const byString = ProductModel.getById('2');

    expect(byNumber).not.toBeNull();
    expect(byNumber.kategori).toBe('KRS & Perwalian');
    expect(byString).not.toBeNull();
    expect(byString.id).toBe(2);
  });

  it('getById() mengembalikan null jika ID tidak ditemukan atau tidak valid', () => {
    expect(ProductModel.getById(999)).toBeNull();
    expect(ProductModel.getById('bukan-angka')).toBeNull();
  });

  it('getByCategory() memfilter modul secara case-insensitive', () => {
    const adminModules = ProductModel.getByCategory('administrasi');
    const emptyModules = ProductModel.getByCategory('Kategori Tidak Ada');

    expect(adminModules).toHaveLength(2);
    expect(adminModules.every((p) => p.kategori === 'Administrasi')).toBe(true);
    expect(emptyModules).toEqual([]);
  });
});
