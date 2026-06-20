import React, { useState, useEffect, useCallback } from 'react';
import { orderApi, customerApi, productApi } from '../services/api';
import toast from 'react-hot-toast';
import { Plus, Search, Trash2, ShoppingCart, Eye, X, ChevronDown } from 'lucide-react';

const STATUS_OPTIONS = ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'];
const STATUS_BADGE = { pending:'amber', confirmed:'blue', shipped:'accent', delivered:'green', cancelled:'red' };

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [showDetail, setShowDetail] = useState(null);
  const [form, setForm] = useState({ customer_id: '', notes: '', items: [] });
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    const params = {};
    if (filterStatus) params.status = filterStatus;
    orderApi.list(params).then(r => setOrders(r.data)).finally(() => setLoading(false));
  }, [filterStatus]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    customerApi.list({ limit: 100 }).then(r => setCustomers(r.data));
    productApi.list({ limit: 100 }).then(r => setProducts(r.data));
  }, []);

  const filteredOrders = orders.filter(o => {
    if (!search) return true;
    const name = `${o.customer?.first_name} ${o.customer?.last_name}`.toLowerCase();
    return name.includes(search.toLowerCase()) || String(o.id).includes(search);
  });

  const addItem = () => setForm(f => ({ ...f, items: [...f.items, { product_id: '', quantity: 1 }] }));
  const removeItem = (i) => setForm(f => ({ ...f, items: f.items.filter((_, idx) => idx !== i) }));
  const updateItem = (i, key, val) => setForm(f => ({ ...f, items: f.items.map((it, idx) => idx === i ? { ...it, [key]: val } : it) }));

  const orderTotal = form.items.reduce((sum, item) => {
    const product = products.find(p => p.id === parseInt(item.product_id));
    return sum + (product ? product.price * (parseInt(item.quantity) || 0) : 0);
  }, 0);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.items.length || form.items.some(i => !i.product_id)) {
      toast.error('Add at least one item with a product selected');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        customer_id: parseInt(form.customer_id),
        notes: form.notes,
        items: form.items.map(i => ({ product_id: parseInt(i.product_id), quantity: parseInt(i.quantity) }))
      };
      await orderApi.create(payload);
      toast.success('Order created successfully');
      setShowCreate(false);
      setForm({ customer_id: '', notes: '', items: [] });
      load();
      productApi.list({ limit: 100 }).then(r => setProducts(r.data));
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (orderId, status) => {
    try {
      await orderApi.updateStatus(orderId, status);
      toast.success(`Order status updated to ${status}`);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this order? Stock will be restored for non-cancelled orders.')) return;
    try {
      await orderApi.delete(id);
      toast.success('Order deleted');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div><h2>Orders</h2><p>Manage customer orders and track fulfillment</p></div>
        <button className="btn btn-primary" onClick={() => setShowCreate(true)}><Plus size={15} /> New Order</button>
      </div>
      <div className="page-body">
        <div className="toolbar">
          <div className="search-wrap">
            <Search size={14} />
            <input placeholder="Search by customer or order ID…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={{ width: 'auto' }}>
            <option value="">All Statuses</option>
            {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>)}
          </select>
        </div>

        {loading ? (
          <div className="loading"><div className="spinner" /><span>Loading…</span></div>
        ) : filteredOrders.length === 0 ? (
          <div className="empty-state"><ShoppingCart /><h3>No orders found</h3><p>Create your first order to get started.</p></div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Order ID</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th><th>Created</th><th>Actions</th></tr></thead>
              <tbody>
                {filteredOrders.map(o => (
                  <tr key={o.id}>
                    <td><span className="sku">#{String(o.id).padStart(5,'0')}</span></td>
                    <td><strong>{o.customer?.first_name} {o.customer?.last_name}</strong></td>
                    <td>{o.order_items?.length ?? 0} item(s)</td>
                    <td><strong>${o.total_amount.toFixed(2)}</strong></td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span className={`badge badge-${STATUS_BADGE[o.status]}`}>{o.status}</span>
                        <div style={{ position: 'relative' }}>
                          <select
                            value={o.status}
                            onChange={e => handleStatusChange(o.id, e.target.value)}
                            style={{ width: 'auto', padding: '3px 8px', fontSize: 11, background: 'var(--bg-elevated)' }}
                          >
                            {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                          </select>
                        </div>
                      </div>
                    </td>
                    <td>{new Date(o.created_at).toLocaleDateString()}</td>
                    <td>
                      <div className="actions">
                        <button className="btn btn-secondary btn-sm btn-icon" title="View details" onClick={() => setShowDetail(o)}><Eye size={13} /></button>
                        <button className="btn btn-danger btn-sm btn-icon" title="Delete" onClick={() => handleDelete(o.id)}><Trash2 size={13} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Create Order Modal */}
      {showCreate && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowCreate(false)}>
          <div className="modal" style={{ maxWidth: 640 }}>
            <div className="modal-header">
              <h3>Create New Order</h3>
              <button className="btn btn-secondary btn-sm btn-icon" onClick={() => setShowCreate(false)}>✕</button>
            </div>
            <form onSubmit={handleCreate}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Customer <span>*</span></label>
                  <select required value={form.customer_id} onChange={e => setForm({...form, customer_id: e.target.value})}>
                    <option value="">Select customer…</option>
                    {customers.map(c => <option key={c.id} value={c.id}>{c.first_name} {c.last_name} — {c.email}</option>)}
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Order Items <span>*</span></label>
                  {form.items.map((item, i) => {
                    const product = products.find(p => p.id === parseInt(item.product_id));
                    return (
                      <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 80px auto', gap: 8, marginBottom: 8 }}>
                        <select value={item.product_id} onChange={e => updateItem(i, 'product_id', e.target.value)}>
                          <option value="">Select product…</option>
                          {products.map(p => (
                            <option key={p.id} value={p.id} disabled={p.stock_quantity === 0}>
                              {p.name} (SKU: {p.sku}) — Stock: {p.stock_quantity}
                            </option>
                          ))}
                        </select>
                        <input type="number" min="1" max={product?.stock_quantity ?? 9999} value={item.quantity}
                          onChange={e => updateItem(i, 'quantity', e.target.value)} />
                        <button type="button" className="btn btn-danger btn-icon" onClick={() => removeItem(i)}><X size={14} /></button>
                      </div>
                    );
                  })}
                  <button type="button" className="btn btn-secondary btn-sm" onClick={addItem} style={{ marginTop: 4 }}><Plus size={13} /> Add Item</button>
                </div>

                {form.items.length > 0 && (
                  <div style={{ background: 'var(--bg-elevated)', borderRadius: 8, padding: '12px 16px', marginBottom: 16, fontSize: 14 }}>
                    {form.items.map((item, i) => {
                      const p = products.find(pr => pr.id === parseInt(item.product_id));
                      if (!p) return null;
                      return (
                        <div key={i} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4, color: 'var(--text-secondary)' }}>
                          <span>{p.name} × {item.quantity}</span>
                          <span>${(p.price * (parseInt(item.quantity)||0)).toFixed(2)}</span>
                        </div>
                      );
                    })}
                    <div style={{ borderTop: '1px solid var(--border)', marginTop: 8, paddingTop: 8, display: 'flex', justifyContent: 'space-between', fontWeight: 600, color: 'var(--text-primary)' }}>
                      <span>Total</span><span>${orderTotal.toFixed(2)}</span>
                    </div>
                  </div>
                )}

                <div className="form-group">
                  <label className="form-label">Notes</label>
                  <textarea value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} placeholder="Optional notes…" style={{minHeight:60}} />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Placing…' : `Place Order · $${orderTotal.toFixed(2)}`}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Order Detail Modal */}
      {showDetail && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowDetail(null)}>
          <div className="modal" style={{ maxWidth: 520 }}>
            <div className="modal-header">
              <h3>Order #{String(showDetail.id).padStart(5,'0')}</h3>
              <button className="btn btn-secondary btn-sm btn-icon" onClick={() => setShowDetail(null)}>✕</button>
            </div>
            <div className="modal-body">
              <div style={{ marginBottom: 16, padding: '12px 16px', background: 'var(--bg-elevated)', borderRadius: 8, fontSize: 14 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ color: 'var(--text-muted)' }}>Customer</span>
                  <strong>{showDetail.customer?.first_name} {showDetail.customer?.last_name}</strong>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ color: 'var(--text-muted)' }}>Status</span>
                  <span className={`badge badge-${STATUS_BADGE[showDetail.status]}`}>{showDetail.status}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span style={{ color: 'var(--text-muted)' }}>Date</span>
                  <span>{new Date(showDetail.created_at).toLocaleString()}</span>
                </div>
                {showDetail.notes && (
                  <div style={{ marginTop: 8, color: 'var(--text-muted)', fontSize: 13 }}>{showDetail.notes}</div>
                )}
              </div>
              <h4 style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-muted)', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.05em' }}>Items</h4>
              {showDetail.order_items?.map(item => (
                <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid var(--border)', fontSize: 14 }}>
                  <div>
                    <div style={{ fontWeight: 500, color: 'var(--text-primary)' }}>{item.product?.name}</div>
                    <div className="sku">{item.product?.sku} · Qty: {item.quantity} × ${item.unit_price.toFixed(2)}</div>
                  </div>
                  <strong>${item.subtotal.toFixed(2)}</strong>
                </div>
              ))}
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '14px 0 0', fontWeight: 700, fontSize: 16 }}>
                <span>Total</span><span>${showDetail.total_amount.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
