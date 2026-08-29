import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getProducts, getCategories, createProduct, updateProduct, deleteProduct, createCategory } from '../api/api';
import Modal from '../components/Modal';
import Toast from '../components/Toast';
import { HiOutlineSearch, HiOutlinePlus, HiOutlinePencil, HiOutlineTrash, HiOutlineCube } from 'react-icons/hi';

export default function ProductsPage() {
  const { user, isAdmin, isManager, isKasir } = useAuth();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [form, setForm] = useState({ sku: '', name: '', category_id: '', price: '' });
  const [categoryName, setCategoryName] = useState('');

  const canEdit = isAdmin || isManager;

  const loadData = async () => {
    try {
      const [prodRes, catRes] = await Promise.all([
        getProducts({ outlet_id: user?.outlet_id }),
        getCategories(),
      ]);
      setProducts(prodRes.data);
      setCategories(catRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const handleSave = async () => {
    try {
      if (editingProduct) {
        await updateProduct(editingProduct.id, {
          sku: form.sku,
          name: form.name,
          category_id: form.category_id ? Number(form.category_id) : null,
          price: Number(form.price),
        });
        setToast({ message: 'Produk berhasil diupdate', type: 'success' });
      } else {
        await createProduct({
          sku: form.sku,
          name: form.name,
          category_id: form.category_id ? Number(form.category_id) : null,
          price: Number(form.price),
        });
        setToast({ message: 'Produk berhasil ditambahkan', type: 'success' });
      }
      setShowModal(false);
      setEditingProduct(null);
      setForm({ sku: '', name: '', category_id: '', price: '' });
      loadData();
    } catch (err) {
      setToast({ message: err.response?.data?.detail || 'Gagal menyimpan produk', type: 'error' });
    }
  };

  const handleEdit = (product) => {
    setEditingProduct(product);
    setForm({
      sku: product.sku,
      name: product.name,
      category_id: product.category_id || '',
      price: product.price,
    });
    setShowModal(true);
  };

  const handleDelete = async (product) => {
    if (!confirm(`Hapus produk "${product.name}"?`)) return;
    try {
      await deleteProduct(product.id);
      setToast({ message: 'Produk dihapus', type: 'success' });
      loadData();
    } catch (err) {
      setToast({ message: err.response?.data?.detail || 'Gagal menghapus', type: 'error' });
    }
  };

  const handleAddCategory = async () => {
    try {
      await createCategory({ name: categoryName });
      setToast({ message: 'Kategori ditambahkan', type: 'success' });
      setCategoryName('');
      setShowCategoryModal(false);
      loadData();
    } catch (err) {
      setToast({ message: err.response?.data?.detail || 'Gagal', type: 'error' });
    }
  };

  const filtered = products.filter(
    (p) =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase())
  );

  const formatRupiah = (n) => 'Rp ' + (n || 0).toLocaleString('id-ID');

  if (loading) return <div className="main-content"><div className="loading-spinner" /></div>;

  return (
    <div className="main-content">
      {toast && <Toast {...toast} onClose={() => setToast(null)} />}

      <div className="page-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h1 className="page-title">Produk</h1>
          <p className="page-subtitle">Daftar produk — {products.length} item</p>
        </div>
        {canEdit && (
          <div style={{ display: 'flex', gap: '8px' }}>
            <button className="btn btn-ghost" onClick={() => setShowCategoryModal(true)}>
              <HiOutlinePlus /> Kategori
            </button>
            <button className="btn btn-primary" onClick={() => { setEditingProduct(null); setForm({ sku: '', name: '', category_id: '', price: '' }); setShowModal(true); }}>
              <HiOutlinePlus /> Tambah Produk
            </button>
          </div>
        )}
      </div>

      <div className="search-bar" style={{ marginBottom: '20px', maxWidth: '400px' }}>
        <HiOutlineSearch className="search-icon" />
        <input
          className="form-input"
          placeholder="Cari nama atau SKU..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>SKU</th>
              <th>Nama Produk</th>
              <th>Kategori</th>
              <th>Harga</th>
              {canEdit && <th style={{ width: '120px' }}>Aksi</th>}
            </tr>
          </thead>
          <tbody>
            {filtered.map((product) => (
              <tr key={product.id}>
                <td><code style={{ color: '#00C8FF', fontSize: '0.85rem' }}>{product.sku}</code></td>
                <td style={{ fontWeight: 500 }}>{product.name}</td>
                <td>
                  {product.category_name && (
                    <span className="badge badge-manager">{product.category_name}</span>
                  )}
                </td>
                <td style={{ fontWeight: 600, color: 'var(--accent-primary-hover)' }}>{formatRupiah(product.price)}</td>
                {canEdit && (
                  <td>
                    <div style={{ display: 'flex', gap: '4px' }}>
                      <button className="btn btn-icon btn-ghost btn-sm" onClick={() => handleEdit(product)}>
                        <HiOutlinePencil />
                      </button>
                      <button className="btn btn-icon btn-ghost btn-sm" style={{ color: 'var(--accent-danger)' }} onClick={() => handleDelete(product)}>
                        <HiOutlineTrash />
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <div className="empty-state">
            <div className="empty-state-icon"><HiOutlineCube /></div>
            <div className="empty-state-text">Tidak ada produk ditemukan</div>
          </div>
        )}
      </div>

      {/* Product Modal */}
      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editingProduct ? 'Edit Produk' : 'Tambah Produk Baru'}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setShowModal(false)}>Batal</button>
            <button className="btn btn-primary" onClick={handleSave}>Simpan</button>
          </>
        }
      >
        <div className="form-group">
          <label className="form-label">SKU</label>
          <input className="form-input" value={form.sku} onChange={(e) => setForm({ ...form, sku: e.target.value })} placeholder="MKN-001" />
        </div>
        <div className="form-group">
          <label className="form-label">Nama Produk</label>
          <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Nasi Goreng" />
        </div>
        <div className="form-group">
          <label className="form-label">Kategori</label>
          <select className="form-select" value={form.category_id} onChange={(e) => setForm({ ...form, category_id: e.target.value })}>
            <option value="">— Pilih Kategori —</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Harga (Rp)</label>
          <input className="form-input" type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="25000" />
        </div>
      </Modal>

      {/* Category Modal */}
      <Modal
        isOpen={showCategoryModal}
        onClose={() => setShowCategoryModal(false)}
        title="Tambah Kategori"
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setShowCategoryModal(false)}>Batal</button>
            <button className="btn btn-primary" onClick={handleAddCategory}>Simpan</button>
          </>
        }
      >
        <div className="form-group">
          <label className="form-label">Nama Kategori</label>
          <input className="form-input" value={categoryName} onChange={(e) => setCategoryName(e.target.value)} placeholder="Minuman" />
        </div>
      </Modal>
    </div>
  );
}
