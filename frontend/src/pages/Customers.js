import React, { useState, useEffect, useCallback } from 'react';
import { customerApi } from '../services/api';
import toast from 'react-hot-toast';
import { Plus, Search, Pencil, Trash2, Users } from 'lucide-react';

const EMPTY = { first_name: '', last_name: '', email: '', phone: '', address: '' };

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    customerApi.list({ search }).then(r => setCustomers(r.data)).finally(() => setLoading(false));
  }, [search]);

  useEffect(() => { load(); }, [load]);

  const openCreate = () => { setEditing(null); setForm(EMPTY); setShowModal(true); };
  const openEdit = (c) => { setEditing(c); setForm({ first_name: c.first_name, last_name: c.last_name, email: c.email, phone: c.phone || '', address: c.address || '' }); setShowModal(true); };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editing) {
        await customerApi.update(editing.id, form);
        toast.success('Customer updated');
      } else {
        await customerApi.create(form);
        toast.success('Customer created');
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
    if (!window.confirm('Delete this customer? This may affect their orders.')) return;
    try {
      await customerApi.delete(id);
      toast.success('Customer deleted');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const f = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <div>
      <div className="page-header">
        <div><h2>Customers</h2><p>Manage customer accounts and contact details</p></div>
        <button className="btn btn-primary" onClick={openCreate}><Plus size={15} /> Add Customer</button>
      </div>
      <div className="page-body">
        <div className="toolbar">
          <div className="search-wrap">
            <Search size={14} />
            <input placeholder="Search by name or email…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
        </div>

        {loading ? (
          <div className="loading"><div className="spinner" /><span>Loading…</span></div>
        ) : customers.length === 0 ? (
          <div className="empty-state"><Users /><h3>No customers found</h3><p>Add your first customer to start placing orders.</p></div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>#</th><th>Name</th><th>Email</th><th>Phone</th><th>Address</th><th>Joined</th><th>Actions</th></tr></thead>
              <tbody>
                {customers.map(c => (
                  <tr key={c.id}>
                    <td><span className="sku">#{c.id}</span></td>
                    <td><strong>{c.first_name} {c.last_name}</strong></td>
                    <td>{c.email}</td>
                    <td>{c.phone || <span style={{color:'var(--text-muted)'}}>—</span>}</td>
                    <td style={{maxWidth:200, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap'}}>{c.address || <span style={{color:'var(--text-muted)'}}>—</span>}</td>
                    <td>{new Date(c.created_at).toLocaleDateString()}</td>
                    <td>
                      <div className="actions">
                        <button className="btn btn-secondary btn-sm btn-icon" onClick={() => openEdit(c)}><Pencil size={13} /></button>
                        <button className="btn btn-danger btn-sm btn-icon" onClick={() => handleDelete(c.id)}><Trash2 size={13} /></button>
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
              <h3>{editing ? 'Edit Customer' : 'Add Customer'}</h3>
              <button className="btn btn-secondary btn-sm btn-icon" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">First Name <span>*</span></label>
                    <input required value={form.first_name} onChange={f('first_name')} placeholder="Alice" />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Last Name <span>*</span></label>
                    <input required value={form.last_name} onChange={f('last_name')} placeholder="Johnson" />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Email <span>*</span></label>
                  <input required type="email" value={form.email} onChange={f('email')} placeholder="alice@example.com" />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input type="tel" value={form.phone} onChange={f('phone')} placeholder="+1-555-0101" />
                </div>
                <div className="form-group">
                  <label className="form-label">Address</label>
                  <textarea value={form.address} onChange={f('address')} placeholder="123 Main St, City, State ZIP" />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save Changes' : 'Create Customer'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
