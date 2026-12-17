import { NavLink, Outlet } from 'react-router-dom';

const MENUS = {
  seller: [
    ['/seller', 'Dashboard', true], ['/seller/products', 'My Products'], ['/seller/coupons', 'Coupons'], ['/seller/inventory', 'Inventory & Stock'],
    ['/seller/orders', 'Orders & Returns'], ['/seller/earnings', 'Earnings'], ['/seller/profile', 'Shop Profile'],
  ],
  admin: [
    ['/admin', 'Dashboard', true], ['/admin/users', 'Users'], ['/admin/sellers', 'Sellers'], ['/admin/catalog', 'Products & Categories'], ['/admin/coupons', 'Coupons'],
    ['/admin/inventory', 'Inventory'], ['/admin/orders', 'Orders & Delivery'], ['/admin/banners', 'Banners'],
    ['/admin/finance', 'Commissions & Payouts'], ['/admin/reports', 'Reports'],
  ],
  delivery: [['/delivery', 'My Deliveries', true], ['/delivery/history', 'History']],
};

export default function DashboardLayout({ role }) {
  return (
    <div className="container-fluid">
      <div className="row">
        <aside className="col-12 col-md-3 col-lg-2 sidebar p-3">
          <h6 className="text-uppercase text-muted small mb-3">{role} panel</h6>
          <ul className="nav flex-column">
            {MENUS[role].map(([to, label, end]) => (
              <li className="nav-item" key={to}><NavLink end={!!end} to={to} className="nav-link">{label}</NavLink></li>
            ))}
          </ul>
        </aside>
        <main className="col-12 col-md-9 col-lg-10 p-4"><Outlet /></main>
      </div>
    </div>
  );
}
