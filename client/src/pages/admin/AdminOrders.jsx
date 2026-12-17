import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import api, { errMsg, fmtDate, money, shortId } from '../../api.js';
import StatusBadge from '../../components/StatusBadge.jsx';
import Loader from '../../components/Loader.jsx';

export default function AdminOrders() {
  const [orders, setOrders] = useState(null);
  const [partners, setPartners] = useState([]);
  const [status, setStatus] = useState('');
  const [pick, setPick] = useState({});

  const load = () => api.get('/admin/orders', { params: { status } }).then((r) => setOrders(r.data));
  useEffect(() => { load(); }, [status]); // eslint-disable-line
  useEffect(() => { api.get('/admin/delivery-partners').then((r) => setPartners(r.data)); }, []);

  const run = async (fn, msg) => { try { await fn(); toast.success(msg); load(); } catch (e) { toast.error(errMsg(e)); } };
  if (!orders) return <Loader />;
  return (
    <>
      <div className="d-flex justify-content-between mb-3"><h4>Orders & delivery</h4>
        <select className="form-select w-auto" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All</option>
          {['placed', 'confirmed', 'packed', 'out_for_delivery', 'delivered', 'return_requested', 'return_approved', 'returned', 'cancelled'].map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
        </select></div>
      <div className="table-responsive card"><table className="table align-middle mb-0">
        <thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th><th>Delivery partner</th><th>Actions</th></tr></thead>
        <tbody>
          {orders.map((o) => {
            const assignable = ['confirmed', 'packed', 'return_approved'].includes(o.status);
            return (
              <tr key={o._id}>
                <td>#{shortId(o._id)}<div className="small text-muted">{fmtDate(o.createdAt)}</div></td>
                <td>{o.customer?.name}</td><td>{money(o.total)}</td><td><StatusBadge status={o.status} /></td>
                <td>{o.deliveryPartner?.name || '—'}</td>
                <td style={{ minWidth: 260 }}>
                  {assignable && (
                    <div className="input-group input-group-sm">
                      <select className="form-select" value={pick[o._id] || ''} onChange={(e) => setPick({ ...pick, [o._id]: e.target.value })}>
                        <option value="">Select partner</option>{partners.map((p) => <option key={p._id} value={p._id}>{p.name}</option>)}
                      </select>
                      <button className="btn btn-outline-dark" disabled={!pick[o._id]} onClick={() => run(() => api.put(`/admin/orders/${o._id}/assign`, { partnerId: pick[o._id] }), 'Delivery partner assigned')}>Assign</button>
                    </div>
                  )}
                  {o.status === 'return_requested' && (
                    <div className="d-flex gap-1">
                      <button className="btn btn-sm btn-success" onClick={() => run(() => api.put(`/admin/orders/${o._id}/return`, { action: 'approve' }), 'Return approved')}>Approve return</button>
                      <button className="btn btn-sm btn-outline-danger" onClick={() => run(() => api.put(`/admin/orders/${o._id}/return`, { action: 'reject' }), 'Return rejected')}>Reject</button>
                    </div>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table></div>
    </>
  );
}
