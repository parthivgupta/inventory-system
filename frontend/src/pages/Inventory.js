import React, { useState, useEffect } from 'react';
import { inventoryApi } from '../services/api';
import toast from 'react-hot-toast';
import { Warehouse, RefreshCw, TrendingUp, TrendingDown } from 'lucide-react';

export default function Inventory() {
  const [inventory, setInventory] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [adjustModal, setAdjustModal] = useState(null);
  const [adjustForm, setAdjustForm] = useState({ quantity_change: '', reason: '' });
  const [saving, setSaving] = useState(false);
  const [filterStatus, setFilterStatus] = useState('');

  const load = () => {
    setLoading(true);
    Promise.all([inventoryApi.list(), inventoryApi.summary()])
      .then(([invRes, sumRes]) => {
        setInventory(invRes.data);
        setSummary(sumRes.data);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, []);

  const filtered = inventory.filter(i => !filterStatus || i.status === filterStatus);

  const handleAdjust = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const qty = parseInt(adjustForm.quantity_change);
      if (isNaN(qty) || qty === 0) { toast.error('Enter a non-zero quantity change'); return; }
      await inventoryApi.adjust({ product_id: adjustModal.product_id, quantity_change: qty, reason: adjustForm.reason });
      toast.success(`Stock adjusted by ${qty > 0 ? '+' : ''}${qty}`);
      setAdjustModal(null);
      setAdjustForm({ quantity_change: '', reason: '' });
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const statusBadge = (status) => ({
    in_stock: <span className="badge badge-green">In Stock</span>,
    low_stock: <span className="badge badge-amber">Low Stock</span>,
    out_of_stock: <span className="badge badge-red">Out of Stock</span>,
  }[status]);

  return (
    <div>
      <div className="page-header">
        <div><h2>Inventory</h2><p>Track stock levels and make adjustments</p></div>
        <button className="btn btn-secondary" onClick={load}><RefreshCw size={14} /> Refresh</button>
      </div>
      <div className="page-body">
        {summary && (
          <div className="stat-grid">
            <div className="stat-card accent">
              <div className="stat-label">Total Products</div>
              <div className="stat-value">{summary.total_products}</div>
            </div>
            <div className="stat-card green">
              <div className="stat-label">In Stock</div>
              <div className="stat-value">{summary.in_stock}</div>
            </div>
            <div className="stat-card amber">
              <div className="stat-label">Low Stock</div>
              <div className="stat-value">{summary.low_stock}</div>
              <div className="stat-sub">≤ 10 units</div>
            </div>
            <div className="stat-card red">
              <div className="stat-label">Out of Stock</div>
              <div className="stat-value">{summary.out_of_stock}</div>
            </div>
            <div className="stat-card green">
              <div className="stat-label">Inventory Value</div>
              <div className="stat-value">${summary.total_inventory_value.toLocaleString()}</div>
            </div>
          </div>
        )}

        <div className="toolbar">
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={{ width: 'auto' }}>
            <option value="">All Stock Status</option>
            <option value="in_stock">In Stock</option>
            <option value="low_stock">Low Stock</option>
            <option value="out_of_stock">Out of Stock</option>
          </select>
        </div>

        {loading ? (
          <div className="loading"><div className="spinner" /><span>Loading…</span></div>
        ) : filtered.length === 0 ? (
          <div className="empty-state"><Warehouse /><h3>No products</h3><p>Add products first to track inventory.</p></div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Product</th><th>SKU</th><th>Stock</th><th>Status</th><th>Adjust Stock</th></tr></thead>
              <tbody>
                {filtered.map(item => (
                  <tr key={item.product_id}>
                    <td><strong>{item.product_name}</strong></td>
                    <td><span className="sku">{item.sku}</span></td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ width: 120, height: 6, background: 'var(--bg-elevated)', borderRadius: 3, overflow: 'hidden' }}>
                          <div style={{
                            height: '100%',
                            width: `${Math.min(100, (item.stock_quantity / 200) * 100)}%`,
                            background: item.stock_quantity === 0 ? 'var(--red)' : item.stock_quantity <= 10 ? 'var(--amber)' : 'var(--green)',
                            borderRadius: 3,
                            transition: 'width 0.3s ease'
                          }} />
                        </div>
                        <span style={{ fontWeight: 600, color: 'var(--text-primary)', minWidth: 30 }}>{item.stock_quantity}</span>
                      </div>
                    </td>
                    <td>{statusBadge(item.status)}</td>
                    <td>
                      <div className="actions">
                        <button
                          className="btn btn-secondary btn-sm"
                          onClick={() => { setAdjustModal(item); setAdjustForm({ quantity_change: '', reason: '' }); }}
                          title="Adjust stock"
                        >
                          <TrendingUp size={13} /> Adjust
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {adjustModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setAdjustModal(null)}>
          <div className="modal" style={{ maxWidth: 400 }}>
            <div className="modal-header">
              <h3>Adjust Stock</h3>
              <button className="btn btn-secondary btn-sm btn-icon" onClick={() => setAdjustModal(null)}>✕</button>
            </div>
            <form onSubmit={handleAdjust}>
              <div className="modal-body">
                <div style={{ padding: '10px 14px', background: 'var(--bg-elevated)', borderRadius: 8, marginBottom: 16, fontSize: 14 }}>
                  <strong style={{ color: 'var(--text-primary)' }}>{adjustModal.product_name}</strong>
                  <div className="sku">{adjustModal.sku}</div>
                  <div style={{ marginTop: 6, color: 'var(--text-secondary)' }}>Current stock: <strong style={{ color: 'var(--text-primary)' }}>{adjustModal.stock_quantity}</strong></div>
                </div>
                <div className="form-group">
                  <label className="form-label">Quantity Change <span>*</span></label>
                  <input
                    required type="number"
                    value={adjustForm.quantity_change}
                    onChange={e => setAdjustForm({...adjustForm, quantity_change: e.target.value})}
                    placeholder="Use +50 to add, -10 to remove"
                  />
                  <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
                    {adjustForm.quantity_change && !isNaN(parseInt(adjustForm.quantity_change)) && (
                      <>New stock: <strong style={{ color: 'var(--text-primary)' }}>{adjustModal.stock_quantity + parseInt(adjustForm.quantity_change)}</strong></>
                    )}
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Reason</label>
                  <input value={adjustForm.reason} onChange={e => setAdjustForm({...adjustForm, reason: e.target.value})} placeholder="Restock, damage, correction…" />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setAdjustModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Apply Adjustment'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
