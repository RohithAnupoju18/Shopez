import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import api, { errMsg, fmtDate, money, shortId } from '../../api.js';
import StatusBadge from '../../components/StatusBadge.jsx';
import Loader from '../../components/Loader.jsx';

export default function DeliveryDashboard({ history = false }) {
  const [orders, setOrders] = useState(null);
  const [otp, setOtp] = useState({});
  const load = () => api.get('/delivery/assignments', { params: { scope: history ? 'history' : 'active' } }).then((r) => setOrders(r.data));
  useEffect(() => { setOrders(null); load(); }, [history]); // eslint-disable-line

  const run = async (fn, msg) => { try { await fn(); toast.success(msg); load(); } catch (e) { toast.error(errMsg(e)); } };
  if (!orders) return <Loader />;

  return (
    <>
      <h4 className="mb-3">{history ? 'Delivery history' : 'My deliveries & pickups'}</h4>
      {orders.length === 0 && <div className="alert alert-light">{history ? 'No completed deliveries yet.' : 'No active assignments. Check back soon.'}</div>}
      {orders.map((o) => {
        const a = o.shippingAddress;
        const isReturn = o.status === 'return_approved';
        return (
          <div className="card mb-3" key={o._id}><div className="card-body">
            <div className="d-flex justify-content-between flex-wrap gap-2">
              <div><strong>#{shortId(o._id)}</strong> {isReturn && <span className="badge bg-info text-dark">RETURN PICKUP</span>} <small className="text-muted">· {fmtDate(o.updatedAt)}</small></div>
              <StatusBadge status={o.status} />
            </div>
            <div className="mt-2"><strong>{a.name}</strong> · {a.phone}</div>
            <div className="small">{a.line1}, {a.city}, {a.state} - {a.pincode}</div>
            <div className="small text-muted mt-1">{o.items.length} item(s) · {o.paymentMethod === 'cod' && o.paymentStatus !== 'paid' ? <strong className="text-danger">Collect {money(o.total)} (COD)</strong> : 'Prepaid'}</div>

            {!history && o.status === 'packed' && (
              <button className="btn btn-primary btn-sm mt-3" onClick={() => run(() => api.put(`/delivery/${o._id}/start`), 'Marked out for delivery')}>Pick up & start delivery</button>
            )}
            {!history && ['out_for_delivery', 'return_approved'].includes(o.status) && (
              <div className="input-group mt-3" style={{ maxWidth: 380 }}>
                <input className="form-control" placeholder={isReturn ? 'Return OTP from customer' : 'Delivery OTP from customer'} maxLength={6}
                  value={otp[o._id] || ''} onChange={(e) => setOtp({ ...otp, [o._id]: e.target.value })} />
                <button className="btn btn-success" disabled={(otp[o._id] || '').length < 6}
                  onClick={() => run(() => api.post(`/delivery/${o._id}/verify`, { otp: otp[o._id] }), isReturn ? 'Return collected' : 'Delivered!')}>
                  {isReturn ? 'Verify & collect' : 'Verify & deliver'}
                </button>
              </div>
            )}
          </div></div>
        );
      })}
    </>
  );
}
