import { useState, useEffect } from 'react';
import { getOutlets } from '../api/api';
import { HiOutlineOfficeBuilding, HiOutlineLocationMarker } from 'react-icons/hi';

export default function OutletsPage() {
  const [outlets, setOutlets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await getOutlets();
        setOutlets(res.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) return <div className="main-content"><div className="loading-spinner" /></div>;

  return (
    <div className="main-content">
      <div className="page-header">
        <h1 className="page-title">Outlets</h1>
        <p className="page-subtitle">Daftar semua outlet / cabang</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '16px' }}>
        {outlets.map((outlet) => (
          <div className="card" key={outlet.id} style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div className="stat-icon purple">
              <HiOutlineOfficeBuilding />
            </div>
            <div>
              <div style={{ fontWeight: 600, fontSize: '1rem', marginBottom: '4px' }}>{outlet.name}</div>
              {outlet.address && (
                <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <HiOutlineLocationMarker /> {outlet.address}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
