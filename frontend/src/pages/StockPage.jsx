import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getOutletStock, getOutlets, updateStock } from '../api/api';
import Toast from '../components/Toast';
import { HiOutlineArchive, HiOutlineCube } from 'react-icons/hi';

export default function StockPage() {
  const { user, isAdmin, isKasir } = useAuth();
  const [outlets, setOutlets] = useState([]);
  const [selectedOutlet, setSelectedOutlet] = useState(null);
  const [stock, setStock] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [editingStock, setEditingStock] = useState(null);
  const [newQty, setNewQty] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const outRes = await getOutlets();
        setOutlets(outRes.data);
        const defaultOutlet = user?.outlet_id || outRes.data[0]?.id;
        setSelectedOutlet(defaultOutlet);
      } catch (err) {
        console.error(err);
      }
    };
    load();
  }, []);

  useEffect(() => {
    if (!selectedOutlet) return;
    const loadStock = async () => {
      setLoading(true);
      try {
        const res = await getOutletStock(selectedOutlet);
        setStock(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    loadStock();
  }, [selectedOutlet]);

  const handleUpdateStock = async (productId) => {
    try {
      await updateStock(selectedOutlet, productId, { quantity: Number(newQty) });
      setToast({ message: 'Stok berhasil diupdate', type: 'success' });
      setEditingStock(null);
      setNewQty('');
      // Reload
      const res = await getOutletStock(selectedOutlet);
      setStock(res.data);
    } catch (err) {
      setToast({ message: err.response?.data?.detail || 'Gagal update stok', type: 'error' });
    }
  };

  const getStockBadge = (qty) => {
    if (qty <= 0) return <span className="badge" style={{ background: 'var(--accent-danger-bg)', color: 'var(--accent-danger)', borderColor: 'var(--accent-danger)' }}>Habis</span>;
    if (qty <= 10) return <span className="badge" style={{ background: 'var(--accent-warning-bg)', color: 'var(--accent-warning)', borderColor: 'var(--accent-warning)' }}>Rendah</span>;
    return <span className="badge" style={{ background: 'var(--accent-success-bg)', color: 'var(--accent-success)', borderColor: 'var(--accent-success)' }}>Tersedia</span>;
  };

  return (
    <div className="main-content">
      {toast && <Toast {...toast} onClose={() => setToast(null)} />}

      <div className="page-header">
        <h1 className="page-title">Stok</h1>
        <p className="page-subtitle">Stok produk per outlet</p>
      </div>

      {/* Outlet selector (admin can switch) */}
      {isAdmin && (
        <div style={{ marginBottom: '20px', display: 'flex', gap: '8px' }}>
          {outlets.map((o) => (
            <button
              key={o.id}
              className={`category-tab ${selectedOutlet === o.id ? 'active' : ''}`}
              onClick={() => setSelectedOutlet(o.id)}
            >
              <HiOutlineArchive style={{ marginRight: '4px' }} />
              {o.name}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="loading-spinner" />
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <table className="data-table">
            <thead>
              <tr>
                <th>SKU</th>
                <th>Produk</th>
                <th>Kuantitas</th>
                <th>Status</th>
                {!isKasir && <th style={{ width: '150px' }}>Aksi</th>}
              </tr>
            </thead>
            <tbody>
              {stock.map((s) => (
                <tr key={s.id}>
                  <td><code style={{ color: '#00C8FF', fontSize: '0.85rem' }}>{s.product_sku}</code></td>
                  <td style={{ fontWeight: 500 }}>{s.product_name}</td>
                  <td>
                    {editingStock === s.product_id ? (
                      <input
                        className="form-input"
                        type="number"
                        value={newQty}
                        onChange={(e) => setNewQty(e.target.value)}
                        style={{ width: '100px' }}
                        autoFocus
                      />
                    ) : (
                      <span style={{ fontWeight: 700, fontSize: '1.1rem' }}>{s.quantity}</span>
                    )}
                  </td>
                  <td>{getStockBadge(s.quantity)}</td>
                  {!isKasir && (
                    <td>
                      {editingStock === s.product_id ? (
                        <div style={{ display: 'flex', gap: '4px' }}>
                          <button className="btn btn-success btn-sm" onClick={() => handleUpdateStock(s.product_id)}>Simpan</button>
                          <button className="btn btn-ghost btn-sm" onClick={() => setEditingStock(null)}>Batal</button>
                        </div>
                      ) : (
                        <button className="btn btn-ghost btn-sm" onClick={() => { setEditingStock(s.product_id); setNewQty(s.quantity); }}>
                          Edit Stok
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          {stock.length === 0 && (
            <div className="empty-state">
              <div className="empty-state-icon"><HiOutlineCube /></div>
              <div className="empty-state-text">Belum ada stok untuk outlet ini</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
