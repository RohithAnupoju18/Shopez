import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api, { money } from '../../api.js';
import Stat from '../../components/Stat.jsx';
import Loader from '../../components/Loader.jsx';
import { SalesLine, StatusPie, SimpleBar } from '../../components/Charts.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

export default function SellerDashboard() {
  const { user } = useAuth();
  const [d, setD] = useState(null);
  const [seller, setSeller] = useState(null);
  const [recentProducts, setRecentProducts] = useState(null);
  useEffect(() => {
    api.get('/seller/dashboard').then((r) => setD(r.data));
    api.get('/seller/profile').then((r) => setSeller(r.data));
    api.get('/seller/products', { params: { limit: 8 } }).then((r) => setRecentProducts(r.data));
  }, []);
  if (!d || !seller || !recentProducts) return <Loader />;

  return (
    <>
      <h4 className="mb-1">Welcome, {seller.shopName}</h4>
      <p className="text-muted">Hello {user.name}, here's how your shop is doing.</p>
      {seller.status !== 'approved' && (
        <div className={`alert alert-${seller.status === 'pending' ? 'warning' : 'danger'}`}>
          Your seller account is <strong>{seller.status}</strong>. {seller.status === 'pending' ? 'You can add products once an admin approves it.' : 'Contact the admin for details.'}
        </div>
      )}
      <div className="row">
        <Stat label="Revenue (delivered)" value={money(d.revenue)} variant="success" />
        <Stat label="Pending payout" value={money(d.pendingPayout)} variant="warning" />
        <Stat label="Total orders" value={d.orders} />
        <Stat label="Units sold" value={d.unitsSold} />
        <Stat label="Products" value={d.products} />
        <Stat label="Low stock" value={d.lowStock} variant="warning" />
        <Stat label="Out of stock" value={d.outOfStock} variant="danger" />
      </div>
      {(d.lowStock > 0 || d.outOfStock > 0) && <div className="alert alert-warning">⚠️ Some products need restocking. <Link to="/seller/inventory">Open inventory</Link></div>}
      <div className="row g-3">
        <div className="col-lg-8"><div className="card"><div className="card-body"><h6>Sales — last 14 days</h6><SalesLine data={d.salesByDay} /></div></div></div>
        <div className="col-lg-4"><div className="card"><div className="card-body"><h6>Orders by status</h6><StatusPie data={d.byStatus} /></div></div></div>
        <div className="col-12"><div className="card"><div className="card-body"><h6>Top selling products (units)</h6><SimpleBar data={d.topProducts} x="name" y="units" name="Units" /></div></div></div>
        <div className="col-12"><div className="card">
          <div className="card-body d-flex justify-content-between align-items-center">
            <h6 className="mb-0">Recent products</h6><Link to="/seller/products">Manage all products</Link>
          </div>
          {recentProducts.length === 0 ? <p className="text-muted px-3 pb-3 mb-0">No products yet.</p> : (
            <div className="table-responsive"><table className="table table-hover align-middle mb-0">
              <thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th></tr></thead>
              <tbody>{recentProducts.map((p) => (
                <tr key={p._id}>
                  <td>{p.name}<div className="small text-muted">{p.sku || p.brand}</div></td>
                  <td>{p.category?.name}</td><td>{money(p.price)}</td><td>{p.stock}</td>
                  <td>{p.isActive ? 'Active' : 'Inactive'}</td>
                </tr>
              ))}</tbody>
            </table></div>
          )}
        </div></div>
      </div>
    </>
  );
}
