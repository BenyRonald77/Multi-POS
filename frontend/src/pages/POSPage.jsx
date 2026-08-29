import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { getProducts, getOutletStock, getCategories, getOutlets, createTransaction } from '../api/api';
import Toast from '../components/Toast';
import Modal from '../components/Modal';
import { HiOutlineSearch, HiOutlineShoppingCart, HiOutlineTrash, HiOutlineOfficeBuilding, HiOutlineCube, HiOutlineCash, HiOutlineCreditCard, HiOutlineDeviceMobile } from 'react-icons/hi';

export default function POSPage() {
  const { user, isAdmin } = useAuth();
  const [outlets, setOutlets] = useState([]);
  const [selectedOutlet, setSelectedOutlet] = useState(user?.outlet_id || null);
  const [products, setProducts] = useState([]);
  const [stock, setStock] = useState({});
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [showReceipt, setShowReceipt] = useState(false);
  const [lastTransaction, setLastTransaction] = useState(null);
  const [processing, setProcessing] = useState(false);

  // Load available outlets
  useEffect(() => {
    const fetchOutlets = async () => {
      try {
        const res = await getOutlets();
        setOutlets(res.data);
        if (!user?.outlet_id && res.data.length > 0) {
          setSelectedOutlet((prev) => prev || res.data[0].id);
        }
      } catch (err) {
        console.error('Failed to load outlets:', err);
      }
    };
    fetchOutlets();
  }, [user]);

  const loadData = useCallback(async () => {
    if (!selectedOutlet) return;
    try {
      setLoading(true);
      const [prodRes, catRes, stockRes] = await Promise.all([
        getProducts({ outlet_id: selectedOutlet }),
        getCategories(),
        getOutletStock(selectedOutlet),
      ]);
      setProducts(prodRes.data);
      setCategories(catRes.data);

      const stockMap = {};
      stockRes.data.forEach((s) => {
        stockMap[s.product_id] = s.quantity;
      });
      setStock(stockMap);
    } catch (err) {
      console.error('Failed to load data:', err);
    } finally {
      setLoading(false);
    }
  }, [selectedOutlet]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Filter products
  const filteredProducts = products.filter((p) => {
    const matchCategory = selectedCategory === 'all' || p.category_id === selectedCategory;
    const matchSearch =
      !search ||
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase());
    return matchCategory && matchSearch;
  });

  // Cart operations
  const addToCart = (product) => {
    const available = stock[product.id] || 0;
    const inCart = cart.find((c) => c.product_id === product.id);
    const currentQty = inCart ? inCart.qty : 0;

    if (currentQty >= available) {
      setToast({ message: `Stok ${product.name} tidak cukup!`, type: 'error' });
      return;
    }

    if (inCart) {
      setCart(cart.map((c) =>
        c.product_id === product.id ? { ...c, qty: c.qty + 1 } : c
      ));
    } else {
      setCart([...cart, {
        product_id: product.id,
        name: product.name,
        sku: product.sku,
        price: product.price,
        qty: 1,
      }]);
    }
  };

  const updateQty = (productId, delta) => {
    setCart(cart.map((c) => {
      if (c.product_id !== productId) return c;
      const newQty = c.qty + delta;
      if (newQty <= 0) return null;
      const available = stock[productId] || 0;
      if (newQty > available) {
        setToast({ message: 'Stok tidak cukup!', type: 'error' });
        return c;
      }
      return { ...c, qty: newQty };
    }).filter(Boolean));
  };

  const removeFromCart = (productId) => {
    setCart(cart.filter((c) => c.product_id !== productId));
  };

  const clearCart = () => setCart([]);

  const cartTotal = cart.reduce((sum, c) => sum + c.price * c.qty, 0);

  // Checkout
  const handleCheckout = async () => {
    if (cart.length === 0 || !selectedOutlet) return;
    setProcessing(true);

    try {
      const res = await createTransaction({
        outlet_id: selectedOutlet,
        payment_method: paymentMethod,
        items: cart.map((c) => ({ product_id: c.product_id, qty: c.qty })),
      });

      setLastTransaction({ ...res.data, items: cart });
      setShowReceipt(true);
      setCart([]);
      setToast({ message: 'Transaksi berhasil!', type: 'success' });

      // Refresh stock
      loadData();
    } catch (err) {
      setToast({
        message: err.response?.data?.detail || 'Transaksi gagal',
        type: 'error',
      });
    } finally {
      setProcessing(false);
    }
  };

  const currentOutletName =
    outlets.find((o) => o.id === selectedOutlet)?.name || 'Pilih Outlet';

  const formatRupiah = (n) => {
    return 'Rp ' + (n || 0).toLocaleString('id-ID');
  };

  if (loading && !products.length) {
    return (
      <div className="main-content">
        <div className="loading-spinner" />
      </div>
    );
  }

  return (
    <div className="main-content">
      {toast && <Toast {...toast} onClose={() => setToast(null)} />}

      <div className="page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 className="page-title">Point of Sale</h1>
          <p className="page-subtitle">
            Layar kasir — cari produk, tambah ke keranjang, checkout
            {!isAdmin && user?.outlet_name && ` (${user.outlet_name})`}
          </p>
        </div>

        {/* Outlet Switcher for Admin */}
        {isAdmin && outlets.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <HiOutlineOfficeBuilding /> Outlet:
            </span>
            <div style={{ display: 'flex', gap: '6px' }}>
              {outlets.map((o) => (
                <button
                  key={o.id}
                  className={`category-tab ${selectedOutlet === o.id ? 'active' : ''}`}
                  onClick={() => {
                    if (selectedOutlet !== o.id) {
                      setSelectedOutlet(o.id);
                      setCart([]);
                    }
                  }}
                  style={{ padding: '6px 14px', fontSize: '0.8rem' }}
                >
                  {o.name}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="pos-layout">
        {/* Left: Products */}
        <div className="pos-products">
          {/* Search */}
          <div className="search-bar" style={{ marginBottom: '16px' }}>
            <HiOutlineSearch className="search-icon" />
            <input
              className="form-input"
              placeholder="Cari produk (nama / SKU)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          {/* Category Tabs */}
          <div className="category-tabs">
            <button
              className={`category-tab ${selectedCategory === 'all' ? 'active' : ''}`}
              onClick={() => setSelectedCategory('all')}
            >
              Semua
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                className={`category-tab ${selectedCategory === cat.id ? 'active' : ''}`}
                onClick={() => setSelectedCategory(cat.id)}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Product Grid */}
          <div className="product-grid">
            {filteredProducts.map((product) => (
              <div
                key={product.id}
                className="product-card"
                onClick={() => addToCart(product)}
              >
                <div className="product-name">{product.name}</div>
                <div className="product-sku">{product.sku}</div>
                <div className="product-price">{formatRupiah(product.price)}</div>
                <div className="product-stock">
                  Stok: {stock[product.id] ?? 0}
                </div>
              </div>
            ))}
          </div>

          {filteredProducts.length === 0 && (
            <div className="empty-state">
              <div className="empty-state-icon"><HiOutlineCube /></div>
              <div className="empty-state-text">Tidak ada produk ditemukan</div>
            </div>
          )}
        </div>

        {/* Right: Cart */}
        <div className="pos-cart">
          <div className="pos-cart-header">
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1rem', fontWeight: 700, textTransform: 'uppercase' }}>
              <HiOutlineShoppingCart /> Keranjang
              {cart.length > 0 && (
                <span className="badge badge-admin">{cart.length}</span>
              )}
            </h3>
            {cart.length > 0 && (
              <button className="btn btn-ghost btn-sm" onClick={clearCart}>
                Kosongkan
              </button>
            )}
          </div>

          <div className="pos-cart-items">
            {cart.length === 0 ? (
              <div className="empty-state" style={{ padding: '32px 16px' }}>
                <div className="empty-state-icon"><HiOutlineShoppingCart /></div>
                <div className="empty-state-text">Keranjang kosong<br />Klik produk untuk menambahkan</div>
              </div>
            ) : (
              cart.map((item) => (
                <div className="cart-item" key={item.product_id}>
                  <div className="cart-item-info">
                    <div className="cart-item-name">{item.name}</div>
                    <div className="cart-item-price">{formatRupiah(item.price)}</div>
                  </div>
                  <div className="cart-qty-controls">
                    <button className="cart-qty-btn" onClick={() => updateQty(item.product_id, -1)}>-</button>
                    <span className="cart-qty-value">{item.qty}</span>
                    <button className="cart-qty-btn" onClick={() => updateQty(item.product_id, 1)}>+</button>
                  </div>
                  <div className="cart-item-subtotal">{formatRupiah(item.price * item.qty)}</div>
                  <button
                    className="btn btn-icon btn-ghost btn-sm"
                    onClick={() => removeFromCart(item.product_id)}
                    style={{ color: 'var(--accent-danger)' }}
                  >
                    <HiOutlineTrash />
                  </button>
                </div>
              ))
            )}
          </div>

          {cart.length > 0 && (
            <div className="pos-cart-footer">
              <div className="cart-total-row">
                <span className="cart-total-label">Total ({cart.reduce((s, c) => s + c.qty, 0)} item)</span>
                <span className="cart-total-value grand">{formatRupiah(cartTotal)}</span>
              </div>

              <div className="form-group" style={{ marginBottom: '12px' }}>
                <label className="form-label">Metode Pembayaran</label>
                <select
                  className="form-select"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                >
                  <option value="cash">CASH</option>
                  <option value="card">KARTU (Dummy)</option>
                  <option value="qris">QRIS (Dummy)</option>
                </select>
              </div>

              <button
                className="btn btn-success btn-lg"
                style={{ width: '100%' }}
                onClick={handleCheckout}
                disabled={processing}
              >
                {processing ? 'Memproses...' : `Bayar ${formatRupiah(cartTotal)}`}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Receipt Modal */}
      <Modal
        isOpen={showReceipt}
        onClose={() => setShowReceipt(false)}
        title="Struk Transaksi"
        footer={
          <button className="btn btn-primary" onClick={() => setShowReceipt(false)}>
            Tutup
          </button>
        }
      >
        {lastTransaction && (
          <div className="receipt">
            <div className="receipt-header">
              <div className="receipt-store-name">POS Multi-Outlet</div>
              <div style={{ fontSize: '0.8rem', color: '#333', marginTop: '4px' }}>
                {outlets.find((o) => o.id === lastTransaction.outlet_id)?.name || `Outlet #${lastTransaction.outlet_id}`}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#666', marginTop: '4px' }}>
                {new Date(lastTransaction.created_at).toLocaleString('id-ID')}
              </div>
            </div>

            <hr className="receipt-divider" />

            <div style={{ fontSize: '0.8rem', color: '#333', marginBottom: '8px' }}>
              No. Transaksi: #{lastTransaction.id}<br />
              Kasir: {lastTransaction.cashier_name || user?.name}
            </div>

            <hr className="receipt-divider" />

            <div className="receipt-items">
              {lastTransaction.items.map((item, i) => (
                <div className="receipt-item" key={i}>
                  <div>
                    <div>{item.name}</div>
                    <div style={{ fontSize: '0.75rem', color: '#666' }}>
                      {item.qty} x {formatRupiah(item.price || item.price_at_transaction)}
                    </div>
                  </div>
                  <div>{formatRupiah((item.price || item.price_at_transaction) * item.qty)}</div>
                </div>
              ))}
            </div>

            <div className="receipt-total-section">
              <div className="receipt-total">
                <span>TOTAL</span>
                <span>{formatRupiah(lastTransaction.total)}</span>
              </div>
              <div className="receipt-item" style={{ marginTop: '4px' }}>
                <span>Pembayaran</span>
                <span style={{ textTransform: 'uppercase' }}>{lastTransaction.payment_method}</span>
              </div>
            </div>

            <div className="receipt-footer">
              Terima kasih atas kunjungan Anda!<br />
              Barang yang sudah dibeli tidak dapat dikembalikan.
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
