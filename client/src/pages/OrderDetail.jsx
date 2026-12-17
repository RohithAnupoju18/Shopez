import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { toast } from 'react-toastify';
import api, { errMsg, money, fmtDate, shortId } from '../api.js';
import StatusBadge from '../components/StatusBadge.jsx';
import Loader from '../components/Loader.jsx';

export default function OrderDetail() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [reason, setReason] = useState('');

  const load = () => api.get(`/orders/${id}`).then((r) => setOrder(r.data));
  useEffect(() => { load(); }, [id]); // eslint-disable-line

  const act = async (fn, msg) => {
    try { const { data } = await fn(); setOrder({ ...order, ...data }); toast.success(msg); load(); }
    catch (e) { toast.error(errMsg(e)); }
  };

  if (!order) return <Loader />;
  const canCancel = ['placed', 'confirmed'].includes(order.status);
  const a = order.shippingAddress;

  return (
    <div className="container py-4">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h4 className="mb-0">Order #{shortId(order._id)}</h4><StatusBadge status={order.status} />
      </div>
      <div className="row g-4">
        <div className="col-lg-8">
          <div className="card mb-3"><div className="card-body">
            {order.items.map((i, idx) => (
              <div className="d-flex gap-3 mb-2 align-items-center" key={idx}>
                <img src={i.image} width="60" height="60" className="rounded" style={{ objectFit: 'cover' }} alt="" />
                <div className="flex-grow-1">{i.name}{i.variant && <small className="text-muted"> ({i.variant})</small>}<div className="small text-muted">{money(i.price)} × {i.quantity}</div></div>
                <strong>{money(i.price * i.quantity)}</strong>
              </div>
            ))}
            <hr />
            <div className="d-flex justify-content-between"><span>Items</span><span>{money(order.itemsTotal)}</span></div>
            {order.discountTotal > 0 && <div className="d-flex justify-content-between text-success"><span>Coupon {order.coupon?.code}</span><span>-{money(order.discountTotal)}</span></div>}
            <div className="d-flex justify-content-between"><span>Shipping</span><span>{order.shippingFee ? money(order.shippingFee) : 'FREE'}</span></div>
            <div className="d-flex justify-content-between fw-bold"><span>Total</span><span>{money(order.total)}</span></div>
            <small className="text-muted">Payment: {order.paymentMethod.toUpperCase()} · <StatusBadge status={order.paymentStatus} /></small>
          </div></div>

          {order.deliveryOtp && (
            <div className="alert alert-warning">🔐 Delivery OTP: <strong className="fs-5">{order.deliveryOtp}</strong> — share it with the delivery partner only when you receive the package.</div>
          )}
          {order.returnOtp && (
            <div className="alert alert-info">🔐 Return pickup OTP: <strong className="fs-5">{order.returnOtp}</strong> — share it with the delivery partner when they collect the return.</div>
          )}

          {canCancel && <button className="btn btn-outline-danger" onClick={() => window.confirm('Cancel this order?') && act(() => api.put(`/orders/${id}/cancel`), 'Order cancelled')}>Cancel order</button>}
          {order.status === 'delivered' && (
            <div className="card"><div className="card-body">
              <h6>Need to return?</h6>
              <div className="input-group">
                <input className="form-control" placeholder="Reason for return" value={reason} onChange={(e) => setReason(e.target.value)} />
                <button className="btn btn-outline-dark" disabled={!reason} onClick={() => act(() => api.post(`/orders/${id}/return`, { reason }), 'Return requested')}>Request return</button>
              </div>
            </div></div>
          )}
          {order.returnReason && <div className="text-muted small mt-2">Return reason: {order.returnReason}</div>}
        </div>

        <div className="col-lg-4">
          <div className="card mb-3"><div className="card-body">
            <h6>Delivery address</h6>
            <div>{a.name}</div><div className="small">{a.line1}, {a.city}, {a.state} - {a.pincode}</div><div className="small">{a.phone}</div>
            {order.deliveryPartner && <div className="mt-2 small">Delivery partner: <strong>{order.deliveryPartner.name}</strong> {order.deliveryPartner.phone}</div>}
          </div></div>
          <div className="card"><div className="card-body">
            <h6>Order tracking</h6>
            {[...order.statusHistory].reverse().map((h, i) => (
              <div className="timeline-item" key={i}>
                <div className="text-capitalize fw-semibold">{h.status.replace(/_/g, ' ')}</div>
                <small className="text-muted">{fmtDate(h.at)}{h.note && ` · ${h.note}`}</small>
              </div>
            ))}
          </div></div>
        </div>
      </div>
    </div>
  );
}
