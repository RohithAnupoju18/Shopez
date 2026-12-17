import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { money, fmtDate, shortId } from '../api.js';
import StatusBadge from '../components/StatusBadge.jsx';
import Loader from '../components/Loader.jsx';

export default function Orders() {
  const [orders, setOrders] = useState(null);
  useEffect(() => { api.get('/orders').then((r) => setOrders(r.data)); }, []);
  if (!orders) return <Loader />;
  return (
    <div className="container py-4">
      <h4 className="mb-3">My orders</h4>
      {orders.length === 0 && <div className="alert alert-light">No orders yet. <Link to="/products">Start shopping</Link></div>}
      {orders.map((o) => (
        <Link to={`/orders/${o._id}`} key={o._id} className="card mb-2 text-decoration-none text-dark">
          <div className="card-body d-flex flex-wrap justify-content-between align-items-center gap-2">
            <div>
              <div className="fw-semibold">Order #{shortId(o._id)}</div>
              <small className="text-muted">{fmtDate(o.createdAt)} · {o.items.length} item(s)</small>
            </div>
            <div className="fw-bold">{money(o.total)}</div>
            <StatusBadge status={o.status} />
          </div>
        </Link>
      ))}
    </div>
  );
}
