import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import ThemeToggle from './ThemeToggle';
import {
  HiOutlineShoppingCart,
  HiOutlineCube,
  HiOutlineChartBar,
  HiOutlineUsers,
  HiOutlineOfficeBuilding,
  HiOutlineLogout,
  HiOutlineArchive,
} from 'react-icons/hi';

export default function Sidebar() {
  const { user, logout, isAdmin, isManager } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const getInitials = (name) => {
    return name
      ?.split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div className="sidebar-logo">
          <div className="sidebar-logo-icon">P</div>
          <div style={{ flex: 1 }}>
            <div className="sidebar-logo-text">POS System</div>
            <div className="sidebar-logo-sub">Multi-Outlet</div>
          </div>
          <ThemeToggle style={{ width: '32px', height: '32px', fontSize: '1rem' }} />
        </div>
      </div>

      <nav className="sidebar-nav">
        <div className="nav-section-title">Menu Utama</div>

        <NavLink
          to="/pos"
          className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
        >
          <HiOutlineShoppingCart className="nav-icon" />
          <span>POS / Kasir</span>
        </NavLink>

        <NavLink
          to="/products"
          className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
        >
          <HiOutlineCube className="nav-icon" />
          <span>Produk</span>
        </NavLink>

        <NavLink
          to="/stock"
          className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
        >
          <HiOutlineArchive className="nav-icon" />
          <span>Stok</span>
        </NavLink>

        {(isAdmin || isManager) && (
          <>
            <div className="nav-section-title">Laporan</div>
            <NavLink
              to="/reports"
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              <HiOutlineChartBar className="nav-icon" />
              <span>Laporan</span>
            </NavLink>
          </>
        )}

        {isAdmin && (
          <>
            <div className="nav-section-title">Administrasi</div>
            <NavLink
              to="/users"
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              <HiOutlineUsers className="nav-icon" />
              <span>Manajemen User</span>
            </NavLink>
            <NavLink
              to="/outlets"
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              <HiOutlineOfficeBuilding className="nav-icon" />
              <span>Outlets</span>
            </NavLink>
          </>
        )}
      </nav>

      <div className="sidebar-footer">
        <div className="user-info">
          <div className="user-avatar">{getInitials(user?.name)}</div>
          <div style={{ flex: 1 }}>
            <div className="user-name">{user?.name}</div>
            <div className="user-role">{user?.role}</div>
          </div>
          <button
            className="btn btn-icon btn-ghost"
            onClick={handleLogout}
            title="Logout"
          >
            <HiOutlineLogout />
          </button>
        </div>
      </div>
    </aside>
  );
}
