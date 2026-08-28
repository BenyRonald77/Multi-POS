import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Sidebar from './components/Sidebar';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import POSPage from './pages/POSPage';
import ProductsPage from './pages/ProductsPage';
import StockPage from './pages/StockPage';
import ReportsPage from './pages/ReportsPage';
import UsersPage from './pages/UsersPage';
import OutletsPage from './pages/OutletsPage';

function AppLayout({ children }) {
  return (
    <div className="app-layout">
      <Sidebar />
      {children}
    </div>
  );
}

function AppRoutes() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
        <div className="loading-spinner" />
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/pos" /> : <LoginPage />} />

      <Route
        path="/pos"
        element={
          <ProtectedRoute>
            <AppLayout><POSPage /></AppLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/products"
        element={
          <ProtectedRoute>
            <AppLayout><ProductsPage /></AppLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/stock"
        element={
          <ProtectedRoute>
            <AppLayout><StockPage /></AppLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/reports"
        element={
          <ProtectedRoute allowedRoles={['admin', 'manager']}>
            <AppLayout><ReportsPage /></AppLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/users"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AppLayout><UsersPage /></AppLayout>
          </ProtectedRoute>
        }
      />

      <Route
        path="/outlets"
        element={
          <ProtectedRoute allowedRoles={['admin']}>
            <AppLayout><OutletsPage /></AppLayout>
          </ProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to={user ? '/pos' : '/login'} />} />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
