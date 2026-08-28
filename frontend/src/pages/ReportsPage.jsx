import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { getDailyReport, getConsolidatedReport, getOutlets } from '../api/api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { HiOutlineChartBar, HiOutlineCurrencyDollar, HiOutlineShoppingCart, HiOutlineStar } from 'react-icons/hi';

const CHART_COLORS = ['#6366f1', '#06b6d4', '#10b981', '#f59e0b', '#ef4444'];

export default function ReportsPage() {
  const { user, isAdmin } = useAuth();
  const [outlets, setOutlets] = useState([]);
  const [selectedOutlet, setSelectedOutlet] = useState(null);
  const [reportDate, setReportDate] = useState(new Date().toISOString().split('T')[0]);
  const [dailyReport, setDailyReport] = useState(null);
  const [consolidatedReport, setConsolidatedReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState(isAdmin ? 'consolidated' : 'daily');

  useEffect(() => {
    const load = async () => {
      try {
        const outRes = await getOutlets();
        setOutlets(outRes.data);
        setSelectedOutlet(user?.outlet_id || outRes.data[0]?.id);
      } catch (err) {
        console.error(err);
      }
    };
    load();
  }, []);

  useEffect(() => {
    const loadReport = async () => {
      setLoading(true);
      try {
        if (tab === 'consolidated' && isAdmin) {
          const res = await getConsolidatedReport(reportDate);
          setConsolidatedReport(res.data);
        } else if (selectedOutlet) {
          const res = await getDailyReport(selectedOutlet, reportDate);
          setDailyReport(res.data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    loadReport();
  }, [tab, selectedOutlet, reportDate]);

  const formatRupiah = (n) => 'Rp ' + (n || 0).toLocaleString('id-ID');

  const CustomTooltip = ({ active, payload, label }) => {
    if (active && payload?.length) {
      return (
        <div style={{
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border-color)',
          borderRadius: '8px',
          padding: '12px',
          fontSize: '0.85rem',
        }}>
          <p style={{ fontWeight: 600, marginBottom: '4px' }}>{label}</p>
          <p style={{ color: 'var(--accent-success)' }}>{formatRupiah(payload[0].value)}</p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="main-content">
      <div className="page-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h1 className="page-title">Laporan</h1>
          <p className="page-subtitle">Laporan penjualan harian</p>
        </div>
        <div>
          <input
            type="date"
            className="form-input"
            value={reportDate}
            onChange={(e) => setReportDate(e.target.value)}
            style={{ width: '180px' }}
          />
        </div>
      </div>

      {/* Tab switcher */}
      {isAdmin && (
        <div className="category-tabs" style={{ marginBottom: '24px' }}>
          <button
            className={`category-tab ${tab === 'consolidated' ? 'active' : ''}`}
            onClick={() => setTab('consolidated')}
          >
            📊 Konsolidasi (Semua Outlet)
          </button>
          <button
            className={`category-tab ${tab === 'daily' ? 'active' : ''}`}
            onClick={() => setTab('daily')}
          >
            📋 Per Outlet
          </button>
        </div>
      )}

      {/* Outlet selector for daily */}
      {tab === 'daily' && isAdmin && (
        <div style={{ marginBottom: '20px', display: 'flex', gap: '8px' }}>
          {outlets.map((o) => (
            <button
              key={o.id}
              className={`category-tab ${selectedOutlet === o.id ? 'active' : ''}`}
              onClick={() => setSelectedOutlet(o.id)}
            >
              {o.name}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="loading-spinner" />
      ) : tab === 'consolidated' && consolidatedReport ? (
        /* ─── Consolidated Report ─── */
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon purple"><HiOutlineShoppingCart /></div>
              <div>
                <div className="stat-value">{consolidatedReport.total_transactions}</div>
                <div className="stat-label">Total Transaksi</div>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon green"><HiOutlineCurrencyDollar /></div>
              <div>
                <div className="stat-value">{formatRupiah(consolidatedReport.total_revenue)}</div>
                <div className="stat-label">Total Revenue</div>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon cyan"><HiOutlineChartBar /></div>
              <div>
                <div className="stat-value">{consolidatedReport.outlets?.length || 0}</div>
                <div className="stat-label">Jumlah Outlet</div>
              </div>
            </div>
          </div>

          {/* Revenue per Outlet Chart */}
          {consolidatedReport.outlets?.length > 0 && (
            <div className="chart-container">
              <h3 className="chart-title">Revenue per Outlet</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={consolidatedReport.outlets.map((o) => ({ name: o.outlet_name, revenue: o.total_revenue }))}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="name" stroke="#64748b" fontSize={12} />
                  <YAxis stroke="#64748b" fontSize={12} tickFormatter={(v) => `${(v / 1000).toFixed(0)}K`} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="revenue" radius={[8, 8, 0, 0]}>
                    {consolidatedReport.outlets.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {/* Per outlet breakdown */}
          <div style={{ display: 'grid', gap: '16px' }}>
            {consolidatedReport.outlets?.map((outlet) => (
              <div className="card" key={outlet.outlet_id}>
                <div className="card-header">
                  <h3 className="card-title">{outlet.outlet_name}</h3>
                  <span style={{ color: 'var(--accent-success)', fontWeight: 700 }}>
                    {formatRupiah(outlet.total_revenue)}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: '24px', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                  <span>📋 {outlet.total_transactions} transaksi</span>
                </div>
                {outlet.top_products?.length > 0 && (
                  <div style={{ marginTop: '12px' }}>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '8px' }}>Produk Terlaris:</p>
                    {outlet.top_products.map((tp, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', padding: '4px 0' }}>
                        <span><HiOutlineStar style={{ color: 'var(--accent-warning)', marginRight: '4px' }} />{tp.name}</span>
                        <span style={{ color: 'var(--text-muted)' }}>{tp.total_qty} terjual</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </>
      ) : dailyReport ? (
        /* ─── Daily Report ─── */
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-icon purple"><HiOutlineShoppingCart /></div>
              <div>
                <div className="stat-value">{dailyReport.total_transactions}</div>
                <div className="stat-label">Total Transaksi</div>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-icon green"><HiOutlineCurrencyDollar /></div>
              <div>
                <div className="stat-value">{formatRupiah(dailyReport.total_revenue)}</div>
                <div className="stat-label">Total Revenue</div>
              </div>
            </div>
          </div>

          {dailyReport.top_products?.length > 0 && (
            <div className="chart-container">
              <h3 className="chart-title">Produk Terlaris — {dailyReport.outlet_name}</h3>
              <ResponsiveContainer width="100%" height={250}>
                <BarChart data={dailyReport.top_products} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                  <XAxis type="number" stroke="#64748b" fontSize={12} />
                  <YAxis dataKey="name" type="category" stroke="#64748b" fontSize={12} width={120} />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="total_sales" radius={[0, 8, 8, 0]}>
                    {dailyReport.top_products.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}

          {dailyReport.total_transactions === 0 && (
            <div className="empty-state">
              <div className="empty-state-icon">📊</div>
              <div className="empty-state-text">Belum ada transaksi pada tanggal {reportDate}</div>
            </div>
          )}
        </>
      ) : (
        <div className="empty-state">
          <div className="empty-state-icon">📊</div>
          <div className="empty-state-text">Pilih outlet dan tanggal untuk melihat laporan</div>
        </div>
      )}
    </div>
  );
}
