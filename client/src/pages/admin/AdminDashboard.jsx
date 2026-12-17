import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { money } from '../../api.js';
import Stat from '../../components/Stat.jsx';
import Loader from '../../components/Loader.jsx';
import { SalesLine, StatusPie, SimpleBar } from '../../components/Charts.jsx';

export default function AdminDashboard() {
  const [d, setD] = useState(null);
  useEffect(() => { api.get('/admin/dashboard').then((r) => setD(r.data)); }, []);
  if (!d) return <Loader />;
  return (
    <>
      <h4 className="mb-3">Admin dashboard</h4>
      {d.pendingSellers > 0 && <div className="alert alert-warning">{d.pendingSellers} seller(s) waiting for approval. <Link to="/admin/sellers">Review</Link></div>}
      <div className="row">
        <Stat label="Revenue (delivered)" value={money(d.revenue)} variant="success" />
        <Stat label="Commission earned" value={money(d.commissionEarned)} variant="primary" />
        <Stat label="Pending seller payouts" value={money(d.pendingPayouts)} variant="warning" />
        <Stat label="Total orders" value={d.orders} />
        <Stat label="Customers" value={d.customers} />
        <Stat label="Approved sellers" value={d.sellers} />
        <Stat label="Active products" value={d.products} />
        <Stat label="Low-stock products" value={d.lowStock} variant="danger" />
      </div>
      <div className="row g-3">
        <div className="col-lg-8"><div className="card"><div className="card-body"><h6>Sales — last 14 days</h6><SalesLine data={d.salesByDay} /></div></div></div>
        <div className="col-lg-4"><div className="card"><div className="card-body"><h6>Orders by status</h6><StatusPie data={d.byStatus} /></div></div></div>
        <div className="col-12"><div className="card"><div className="card-body"><h6>Top selling products</h6><SimpleBar data={d.topProducts} x="name" y="units" name="Units" /></div></div></div>
      </div>
    </>
  );
}
