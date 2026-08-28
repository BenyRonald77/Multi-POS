import { useState, useEffect } from 'react';
import { getUsers, createUser, updateUser, deleteUser, getOutlets } from '../api/api';
import Modal from '../components/Modal';
import Toast from '../components/Toast';
import { HiOutlinePlus, HiOutlinePencil, HiOutlineTrash } from 'react-icons/hi';

export default function UsersPage() {
  const [users, setUsers] = useState([]);
  const [outlets, setOutlets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [form, setForm] = useState({
    name: '', email: '', password: '', role: 'kasir', outlet_id: '',
  });

  const loadData = async () => {
    try {
      const [uRes, oRes] = await Promise.all([getUsers(), getOutlets()]);
      setUsers(uRes.data);
      setOutlets(oRes.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadData(); }, []);

  const handleSave = async () => {
    try {
      const payload = { ...form };
      if (payload.outlet_id) payload.outlet_id = Number(payload.outlet_id);
      else payload.outlet_id = null;

      if (editingUser) {
        if (!payload.password) delete payload.password;
        await updateUser(editingUser.id, payload);
        setToast({ message: 'User berhasil diupdate', type: 'success' });
      } else {
        await createUser(payload);
        setToast({ message: 'User berhasil ditambahkan', type: 'success' });
      }
      setShowModal(false);
      setEditingUser(null);
      setForm({ name: '', email: '', password: '', role: 'kasir', outlet_id: '' });
      loadData();
    } catch (err) {
      setToast({ message: err.response?.data?.detail || 'Gagal menyimpan user', type: 'error' });
    }
  };

  const handleEdit = (u) => {
    setEditingUser(u);
    setForm({
      name: u.name,
      email: u.email,
      password: '',
      role: u.role,
      outlet_id: u.outlet_id || '',
    });
    setShowModal(true);
  };

  const handleDelete = async (u) => {
    if (!confirm(`Hapus user "${u.name}"?`)) return;
    try {
      await deleteUser(u.id);
      setToast({ message: 'User dihapus', type: 'success' });
      loadData();
    } catch (err) {
      setToast({ message: err.response?.data?.detail || 'Gagal menghapus', type: 'error' });
    }
  };

  const getRoleBadge = (role) => {
    const cls = role === 'admin' ? 'badge-admin' : role === 'manager' ? 'badge-manager' : 'badge-kasir';
    return <span className={`badge ${cls}`}>{role}</span>;
  };

  if (loading) return <div className="main-content"><div className="loading-spinner" /></div>;

  return (
    <div className="main-content">
      {toast && <Toast {...toast} onClose={() => setToast(null)} />}

      <div className="page-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h1 className="page-title">Manajemen User</h1>
          <p className="page-subtitle">{users.length} user terdaftar</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setEditingUser(null); setForm({ name: '', email: '', password: '', role: 'kasir', outlet_id: '' }); setShowModal(true); }}>
          <HiOutlinePlus /> Tambah User
        </button>
      </div>

      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>Nama</th>
              <th>Email</th>
              <th>Role</th>
              <th>Outlet</th>
              <th style={{ width: '120px' }}>Aksi</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td style={{ fontWeight: 500 }}>{u.name}</td>
                <td style={{ color: 'var(--text-secondary)' }}>{u.email}</td>
                <td>{getRoleBadge(u.role)}</td>
                <td style={{ color: 'var(--text-secondary)' }}>{u.outlet_name || '—'}</td>
                <td>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    <button className="btn btn-icon btn-ghost btn-sm" onClick={() => handleEdit(u)}>
                      <HiOutlinePencil />
                    </button>
                    <button className="btn btn-icon btn-ghost btn-sm" style={{ color: 'var(--accent-danger)' }} onClick={() => handleDelete(u)}>
                      <HiOutlineTrash />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        title={editingUser ? 'Edit User' : 'Tambah User Baru'}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setShowModal(false)}>Batal</button>
            <button className="btn btn-primary" onClick={handleSave}>Simpan</button>
          </>
        }
      >
        <div className="form-group">
          <label className="form-label">Nama</label>
          <input className="form-input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Nama lengkap" />
        </div>
        <div className="form-group">
          <label className="form-label">Email</label>
          <input className="form-input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="email@pos.com" />
        </div>
        <div className="form-group">
          <label className="form-label">Password {editingUser && '(kosongkan jika tidak diubah)'}</label>
          <input className="form-input" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="••••••••" />
        </div>
        <div className="form-group">
          <label className="form-label">Role</label>
          <select className="form-select" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
            <option value="kasir">Kasir</option>
            <option value="manager">Manager</option>
            <option value="admin">Admin</option>
          </select>
        </div>
        <div className="form-group">
          <label className="form-label">Outlet</label>
          <select className="form-select" value={form.outlet_id} onChange={(e) => setForm({ ...form, outlet_id: e.target.value })}>
            <option value="">— Tanpa Outlet (Admin) —</option>
            {outlets.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
          </select>
        </div>
      </Modal>
    </div>
  );
}
