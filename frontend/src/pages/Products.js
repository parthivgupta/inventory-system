import React, { useState, useEffect, useCallback } from 'react';
import { productApi } from '../services/api';
import toast from 'react-hot-toast';
import { Plus, Search, Pencil, Trash2, Package } from 'lucide-react';

const EMPTY_FORM = { name: '', sku: '', description: '', price: '', stock_quantity: '', category: '' };

export default function Products() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const load = useCallback(() => {
    setLoading(true);
    productApi.list({ search }).then(r => setProducts(r.data)).finally(() => setLoading(false));
  }, [search]);

  useEffect(() => { load(); }, [load]);

  const openCreate = () => { setEditing(null); setForm(EMPTY_FORM); setShowModal(true); };
  const openEdit = (p) => {
    setEditing(p);
    setForm({ name: p.name, sku: p.sku, description: p.description || '', price: String(p.price), stock_quantity: String(p.stock_quantity), category: p.category || '' });
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, price: parseFloat(form.price), stock_quantity: parseInt(form.stock_quantity) || 0 };
      if (editing) {
        await productApi.update(editing.id, payload);
        toast.success('Product updated');
      } else {
        await productApi.create(payload);
        toast.success('Product created');
      }
      setShowModal(false);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this product?')) return;
    setDeleting(id);
    try {
      await productApi.delete(id);
      toast.success('Product deleted');
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setDeleting(null);
    }
  };

  const stockBadge = (qty) => {
    if (qty === 0) return <span className="badge badge-red">Out of Stock</span>;
    if (qty <= 10) return <span className="badge badge-amber">Low Stock</span>;
    return <span className="badge badge-green">In Stock</span>;
  };

  return (
    <div>
      <div className="page-header">
        <div><h2>Products</h2><p>Manage your product catalog and SKUs</p></div>
        <button className="btn btn-primary" onClick={openCreate}><Plus size={15} /> Add Product</button>
      </div>
      <div className="page-body">
        <div className="toolbar">
          <div className="search-wrap">
            <Search size={14} />
            <input placeholder="Search by name or SKU…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
        </div>

        {loading ? (
          <div className="loading"><div className="spinner" /><span>Loading…</span></div>
        ) : products.length === 0 ? (
          <div className="empty-state"><Package /><h3>No products found</h3><p>Add your first product to get started.</p></div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Name</th><th>SKU</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {products.map(p => (
                  <tr key={p.id}>
                    <td><strong>{p.name}</strong></td>
                    <td><span className="sku">{p.sku}</span></td>
                    <td>{p.category || <span style={{color:'var(--text-muted)'}}>—</span>}</td>
                    <td><strong>${p.price.toFixed(2)}</strong></td>
                    <td>{p.stock_quantity}</td>
                    <td>{stockBadge(p.stock_quantity)}</td>
                    <td>
                      <div className="actions">
                        <button className="btn btn-secondary btn-sm btn-icon" title="Edit" onClick={() => openEdit(p)}><Pencil size={13} /></button>
                        <button className="btn btn-danger btn-sm btn-icon" title="Delete" disabled={deleting === p.id} onClick={() => handleDelete(p.id)}><Trash2 size={13} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h3>{editing ? 'Edit Product' : 'Add Product'}</h3>
              <button className="btn btn-secondary btn-sm btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Name <span>*</span></label>
                    <input required value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder="Wireless Keyboard" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">SKU <span>*</span></label>
                    <input required value={form.sku} onChange={e => setForm({...form, sku: e.target.value})} placeholder="ELEC-KB-001" disabled={!!editing} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Description</label>
                  <textarea value={form.description} onChange={e => setForm({...form, description: e.target.value})} placeholder="Product description…" />
                </div>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Price (USD) <span>*</span></label>
                    <input required type="number" step="0.01" min="0.01" value={form.price} onChange={e => setForm({...form, price: e.target.value})} placeholder="29.99" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Stock Quantity</label>
                    <input type="number" min="0" value={form.stock_quantity} onChange={e => setForm({...form, stock_quantity: e.target.value})} placeholder="0" />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Category</label>
                  <input value={form.category} onChange={e => setForm({...form, category: e.target.value})} placeholder="Electronics, Furniture…" />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save Changes' : 'Create Product'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
