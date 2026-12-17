import { useEffect, useState } from 'react';
import api, { fmtDate } from '../../api.js';
import Loader from '../../components/Loader.jsx';

export default function AdminInventory() {
  const [rows, setRows] = useState(null);
  const [logs, setLogs] = useState([]);
  const [low, setLow] = useState(true);
  useEffect(() => { api.get('/admin/inventory', { params: { low } }).then((r) => setRows(r.data)); }, [low]);
  useEffect(() => { api.get('/admin/stock-logs').then((r) => setLogs(r.data)); }, []);
  if (!rows) return <Loader />;
  return (
    <>
      <div className="d-flex justify-content-between mb-3"><h4>Inventory monitoring</h4>
        <div className="form-check form-switch"><input id="l" type="checkbox" className="form-check-input" checked={low} onChange={(e) => setLow(e.target.checked)} /><label htmlFor="l" className="form-check-label">Low stock only</label></div></div>
      <div className="table-responsive card mb-4"><table className="table mb-0">
        <thead><tr><th>Product</th><th>Seller</th><th>Category</th><th>Stock</th><th>Reorder at</th><th>Status</th></tr></thead>
        <tbody>
          {rows.map((p) => (
            <tr key={p._id} className={p.outOfStock ? 'table-danger' : p.lowStock ? 'table-warning' : ''}>
              <td>{p.name}</td><td>{p.seller?.name}</td><td>{p.category?.name}</td><td className="fw-bold">{p.stock}</td><td>{p.reorderPoint}</td>
              <td>{p.outOfStock ? 'Out of stock' : p.lowStock ? 'Low stock' : 'OK'}</td>
            </tr>
          ))}
          {rows.length === 0 && <tr><td colSpan="6" className="text-center text-muted py-3">Nothing to show 🎉</td></tr>}
        </tbody>
      </table></div>
      <h6>Recent stock movements</h6>
      <div className="table-responsive card"><table className="table table-sm mb-0">
        <thead><tr><th>Date</th><th>Product</th><th>Change</th><th>Reason</th><th>By</th></tr></thead>
        <tbody>{logs.map((l) => <tr key={l._id}><td>{fmtDate(l.createdAt)}</td><td>{l.product?.name}</td><td className={l.change > 0 ? 'text-success' : 'text-danger'}>{l.change > 0 ? `+${l.change}` : l.change}</td><td className="text-capitalize">{l.reason}</td><td>{l.by?.name}</td></tr>)}</tbody>
      </table></div>
    </>
  );
}
