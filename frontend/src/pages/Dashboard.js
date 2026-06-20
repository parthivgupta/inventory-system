import React, { useState, useEffect } from 'react';
import { inventoryApi, orderApi, customerApi, productApi } from '../services/api';
import { Package, Users, ShoppingCart, TrendingUp, AlertTriangle } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts';

const ORDER_STATUS_COLORS = {
  pending: '#f59e0b',
  confirmed: '#3b82f6',
  shipped: '#6366f1',
  delivered: '#10b981',
  cancelled: '#ef4444',
};

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [orders, setOrders] = useState([]);
  const [customerCount, setCustomerCount] = useState(0);
  const [lowStock, setLowStock] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      inventoryApi.summary(),
      orderApi.list({ limit: 100 }),
      customerApi.list({ limit: 1 }),
      inventoryApi.lowStock(10),
    ]).then(([sumRes, ordRes, custRes, lowRes]) => {
      setSummary(sumRes.data);
      setOrders(ordRes.data);
      setCustomerCount(custRes.data.length);
      setLowStock(lowRes.data);
    }).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="loading"><div className="spinner" /><span>Loading dashboard…</span></div>;

  const totalRevenue = orders.filter(o => o.status !== 'cancelled').reduce((s, o) => s + o.total_amount, 0);

  const statusCounts = orders.reduce((acc, o) => {
    acc[o.status] = (acc[o.status] || 0) + 1;
    return acc;
  }, {});

  const statusData = Object.entries(statusCounts).map(([name, count]) => ({ name, count }));

  const recentOrders = [...orders].slice(0, 5);

  return (
    <div>
      <div className="page-header">
        <div>
          <h2>Dashboard</h2>
          <p>Overview of your inventory and order activity</p>
        </div>
      </div>
      <div className="page-body">
        <div className="stat-grid">
          <div className="stat-card accent">
            <div className="stat-label"><Package size={12} style={{display:'inline', marginRight:4}}/>Products</div>
            <div className="stat-value">{summary?.total_products ?? 0}</div>
            <div className="stat-sub">{summary?.in_stock ?? 0} in stock</div>
          </div>
          <div className="stat-card green">
            <div className="stat-label"><Users size={12} style={{display:'inline', marginRight:4}}/>Customers</div>
            <div className="stat-value">{orders.length > 0 ? new Set(orders.map(o=>o.customer_id)).size : customerCount}</div>
            <div className="stat-sub">Active accounts</div>
          </div>
          <div className="stat-card blue" style={{'--blue':'#3b82f6','--blue-dim':'rgba(59,130,246,0.15)'}}>
            <div className="stat-label"><ShoppingCart size={12} style={{display:'inline', marginRight:4}}/>Orders</div>
            <div className="stat-value">{orders.length}</div>
            <div className="stat-sub">{statusCounts.pending ?? 0} pending</div>
          </div>
          <div className="stat-card green">
            <div className="stat-label"><TrendingUp size={12} style={{display:'inline', marginRight:4}}/>Revenue</div>
            <div className="stat-value">${totalRevenue.toLocaleString('en', {minimumFractionDigits:0, maximumFractionDigits:0})}</div>
            <div className="stat-sub">Inventory value: ${(summary?.total_inventory_value ?? 0).toLocaleString()}</div>
          </div>
          <div className="stat-card amber">
            <div className="stat-label"><AlertTriangle size={12} style={{display:'inline', marginRight:4}}/>Low Stock</div>
            <div className="stat-value">{summary?.low_stock ?? 0}</div>
            <div className="stat-sub">{summary?.out_of_stock ?? 0} out of stock</div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, marginBottom: 24 }}>
          <div className="card">
            <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 16, color: 'var(--text-primary)' }}>Orders by Status</h3>
            {statusData.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>No orders yet</p>
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <BarChart data={statusData} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
                  <XAxis dataKey="name" tick={{ fill: '#94a3b8', fontSize: 12 }} />
                  <YAxis tick={{ fill: '#94a3b8', fontSize: 12 }} />
                  <Tooltip
                    contentStyle={{ background: '#1a1f2e', border: '1px solid #2e3650', borderRadius: 8, fontSize: 13 }}
                    labelStyle={{ color: '#e2e8f0' }}
                  />
                  <Bar dataKey="count" radius={[4,4,0,0]}>
                    {statusData.map((entry) => (
                      <Cell key={entry.name} fill={ORDER_STATUS_COLORS[entry.name] || '#6366f1'} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="card">
            <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 16, color: 'var(--text-primary)' }}>Stock Alerts</h3>
            {lowStock.length === 0 ? (
              <div style={{ color: 'var(--green)', fontSize: 14, padding: '20px 0' }}>✓ All products well-stocked</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {lowStock.slice(0, 5).map(item => (
                  <div key={item.product_id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                    <div>
                      <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--text-primary)' }}>{item.product_name}</div>
                      <div className="sku">{item.sku}</div>
                    </div>
                    <span className={`badge ${item.stock_quantity === 0 ? 'badge-red' : 'badge-amber'}`}>
                      {item.stock_quantity === 0 ? 'Out of stock' : `${item.stock_quantity} left`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <h3 style={{ fontSize: 15, fontWeight: 600, marginBottom: 16, color: 'var(--text-primary)' }}>Recent Orders</h3>
          {recentOrders.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>No orders yet. Create your first order!</p>
          ) : (
            <div className="table-wrap" style={{ border: 'none' }}>
              <table>
                <thead>
                  <tr><th>Order ID</th><th>Customer</th><th>Status</th><th>Amount</th><th>Date</th></tr>
                </thead>
                <tbody>
                  {recentOrders.map(order => (
                    <tr key={order.id}>
                      <td><span className="sku">#{String(order.id).padStart(5,'0')}</span></td>
                      <td><strong>{order.customer?.first_name} {order.customer?.last_name}</strong></td>
                      <td>
                        <span className={`badge badge-${
                          {pending:'amber',confirmed:'blue',shipped:'accent',delivered:'green',cancelled:'red'}[order.status]||'muted'
                        }`}>{order.status}</span>
                      </td>
                      <td><strong>${order.total_amount.toFixed(2)}</strong></td>
                      <td>{new Date(order.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
