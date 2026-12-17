import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import api, { errMsg, fmtDate } from '../../api.js';
import Loader from '../../components/Loader.jsx';
import { SimpleBar } from '../../components/Charts.jsx';

export default function SellerInventory() {
  const [rows, setRows] = useState(null);
  const [logs, setLogs] = useState([]);
  const [qty, setQty] = useState({});
  const [onlyLow, setOnlyLow] = useState(false);

  const load = () => {
    api.get('/seller/inventory').then((r) => setRows(r.data));
    api.get('/seller/stock-logs').then((r) => setLogs(r.data));
  };
  useEffect(load, []);

  const apply = async (p, mode) => {
    const value = Number(qty[p._id]);
    if (!Number.isFinite(value) || qty[p._id] === undefined || qty[p._id] === '') return toast.error('Enter a quantity');
    try {
      await api.put(`/seller/products/${p._id}/stock`, { mode, quantity: value, note: mode === 'set' ? 'Manual adjustment' : 'Restock' });
      toast.success('Stock updated'); setQty({ ...qty, [p._id]: '' }); load();
    } catch (e) { toast.error(errMsg(e)); }
  };

  if (!rows) return <Loader />;
  const shown = onlyLow ? rows.filter((r) => r.lowStock) : rows;

  return (
    <>
      <div className="d-flex justify-content-between mb-3">
        <h4>Inventory & stock</h4>
        <div className="form-check form-switch"><input id="low" type="checkbox" className="form-check-input" checked={onlyLow} onChange={(e) => setOnlyLow(e.target.checked)} /><label htmlFor="low" className="form-check-label">Low stock only</label></div>
      </div>
      <div className="card mb-4"><div className="card-body"><h6>Stock levels</h6><SimpleBar data={rows.slice(0, 12)} x="name" y="stock" name="Stock" color="#ff7a00" height={240} /></div></div>

      <div className="table-responsive card mb-4"><table className="table align-middle mb-0">
        <thead><tr><th>Product</th><th>Stock</th><th>Reorder at</th><th>Status</th><th style={{ width: 340 }}>Update stock</th></tr></thead>
        <tbody>
          {shown.map((p) => (
            <tr key={p._id} className={p.outOfStock ? 'table-danger' : p.lowStock ? 'table-warning' : ''}>
              <td>{p.name}</td><td className="fw-bold">{p.stock}</td><td>{p.reorderPoint}</td>
              <td>{p.outOfStock ? <span className="badge bg-danger">Out of stock</span> : p.lowStock ? <span className="badge bg-warning text-dark">Low stock</span> : <span className="badge bg-success">OK</span>}</td>
              <td>
                <div className="input-group input-group-sm">
                  <input type="number" className="form-control" placeholder="Qty" value={qty[p._id] ?? ''} onChange={(e) => setQty({ ...qty, [p._id]: e.target.value })} />
                  <button className="btn btn-outline-success" onClick={() => apply(p, 'add')}>+ Add</button>
                  <button className="btn btn-outline-dark" onClick={() => apply(p, 'set')}>Set to</button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table></div>

      <h6>Stock log</h6>
      <div className="table-responsive card"><table className="table table-sm mb-0">
        <thead><tr><th>Date</th><th>Product</th><th>Change</th><th>Before → After</th><th>Reason</th><th>Note</th></tr></thead>
        <tbody>
          {logs.map((l) => (
            <tr key={l._id}><td>{fmtDate(l.createdAt)}</td><td>{l.product?.name}</td>
              <td className={l.change > 0 ? 'text-success' : 'text-danger'}>{l.change > 0 ? `+${l.change}` : l.change}</td>
              <td>{l.previousStock} → {l.newStock}</td><td className="text-capitalize">{l.reason}</td><td>{l.note}</td></tr>
          ))}
        </tbody>
      </table></div>
    </>
  );
}
