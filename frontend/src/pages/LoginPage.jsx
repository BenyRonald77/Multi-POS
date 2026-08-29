import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { login } from '../api/api';
import { HiOutlineKey, HiOutlineBriefcase, HiOutlineCash } from 'react-icons/hi';
import ThemeToggle from '../components/ThemeToggle';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { loginUser } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await login(email, password);
      const { access_token, user } = res.data;
      loginUser(access_token, user);

      // Redirect based on role
      if (user.role === 'admin') navigate('/reports');
      else if (user.role === 'manager') navigate('/reports');
      else navigate('/pos');
    } catch (err) {
      if (err.code === 'ERR_NETWORK') {
        setError('Server tidak dapat dihubungi. Pastikan backend sudah berjalan.');
      } else {
        setError(err.response?.data?.detail || 'Login gagal. Cek email & password.');
      }
    } finally {
      setLoading(false);
    }
  };

  // Quick login buttons for demo
  const quickLogin = async (demoEmail) => {
    setEmail(demoEmail);
    setPassword('password123');
    setError('');
    setLoading(true);

    try {
      const res = await login(demoEmail, 'password123');
      const { access_token, user } = res.data;
      loginUser(access_token, user);
      if (user.role === 'admin') navigate('/reports');
      else if (user.role === 'manager') navigate('/reports');
      else navigate('/pos');
    } catch (err) {
      if (err.code === 'ERR_NETWORK') {
        setError('Server tidak dapat dihubungi. Pastikan backend sudah berjalan.');
      } else {
        setError(err.response?.data?.detail || 'Login gagal');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      {/* Theme Toggle — top right */}
      <div style={{ position: 'absolute', top: '20px', right: '20px', zIndex: 10 }}>
        <ThemeToggle />
      </div>

      <div className="login-card animate-slide-up">
        <div className="login-logo">
          <div className="login-logo-icon">P</div>
          <h1 className="login-title">POS Multi-Outlet</h1>
          <p className="login-subtitle">Masuk ke sistem Point of Sale</p>
        </div>

        {error && <div className="login-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input
              type="email"
              className="form-input"
              placeholder="nama@email.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              type="password"
              className="form-input"
              placeholder="--------"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg"
            style={{ width: '100%', marginTop: '8px' }}
            disabled={loading}
          >
            {loading ? 'Memproses...' : 'Masuk'}
          </button>
        </form>

        <div style={{ marginTop: '24px', paddingTop: '24px', borderTop: '2px solid var(--border-color)' }}>
          <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginBottom: '12px', textAlign: 'center', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Demo Quick Login
          </p>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              className="btn btn-ghost btn-sm"
              style={{ flex: 1 }}
              onClick={() => quickLogin('admin@pos.com')}
              disabled={loading}
            >
              <HiOutlineKey /> Admin
            </button>
            <button
              className="btn btn-ghost btn-sm"
              style={{ flex: 1 }}
              onClick={() => quickLogin('manager.jkt@pos.com')}
              disabled={loading}
            >
              <HiOutlineBriefcase /> Manager
            </button>
            <button
              className="btn btn-ghost btn-sm"
              style={{ flex: 1 }}
              onClick={() => quickLogin('kasir.jkt@pos.com')}
              disabled={loading}
            >
              <HiOutlineCash /> Kasir
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
