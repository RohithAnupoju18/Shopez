import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import api, { errMsg, fmtDate, money, shortId } from '../../api.js';
import StatusBadge from '../../components/StatusBadge.jsx';
import Loader from '../../components/Loader.jsx';

export default function SellerOrders() {
  const [orders, setOrders] = useState(null);
  const [status, setStatus] = useState('');
  const load = () => api.get('/seller/orders', { params: { status } }).then((r) => setOrders(r.data));
  useEffect(() => { load(); }, [status]); // eslint-disable-line

  const run = async (fn, msg) => { try { await fn(); toast.success(msg); load(); } catch (e) { toast.error(errMsg(e)); } };
  if (!orders) return <Loader />;

  return (
    <>
      <div className="d-flex justify-content-between mb-3">
        <h4>Orders & returns</h4>
        <select className="form-select w-auto" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All</option>
          {['placed', 'confirmed', 'packed', 'out_for_delivery', 'delivered', 'return_requested', 'return_approved', 'returned', 'cancelled'].map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}
        </select>
      </div>
      {orders.length === 0 && <div className="alert alert-light">No orders found.</div>}
      {orders.map((o) => (
        <div className="card mb-3" key={o._id}><div className="card-body">
          <div className="d-flex justify-content-between flex-wrap gap-2">
            <div><strong>#{shortId(o._id)}</strong> <small className="text-muted">· {o.customer?.name} · {fmtDate(o.createdAt)}</small></div>
            <StatusBadge status={o.status} />
          </div>
          {o.items.map((i, idx) => <div key={idx} className="small mt-1">{i.name} {i.variant && `(${i.variant})`} × {i.quantity} — {money(i.price * i.quantity)}</div>)}
          <div className="small text-muted mt-1">Ship to: {o.shippingAddress.line1}, {o.shippingAddress.city} - {o.shippingAddress.pincode}</div>
          {o.returnReason && <div className="small text-danger mt-1">Return reason: {o.returnReason}</div>}
          <div className="mt-2 d-flex gap-2">
            {o.status === 'placed' && <button className="btn btn-sm btn-primary" onClick={() => run(() => api.put(`/seller/orders/${o._id}/status`, { status: 'confirmed' }), 'Order confirmed')}>Confirm order</button>}
            {o.status === 'confirmed' && <button className="btn btn-sm btn-primary" onClick={() => run(() => api.put(`/seller/orders/${o._id}/status`, { status: 'packed' }), 'Marked as packed')}>Mark as packed</button>}
            {o.status === 'return_requested' && (
              <>
                <button className="btn btn-sm btn-success" onClick={() => run(() => api.put(`/seller/orders/${o._id}/return`, { action: 'approve' }), 'Return approved')}>Approve return</button>
                <button className="btn btn-sm btn-outline-danger" onClick={() => run(() => api.put(`/seller/orders/${o._id}/return`, { action: 'reject' }), 'Return rejected')}>Reject</button>
              </>
            )}
          </div>
        </div></div>
      ))}
    </>
  );
}
