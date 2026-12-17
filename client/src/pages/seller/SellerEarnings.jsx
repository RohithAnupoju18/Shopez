import { useEffect, useState } from 'react';
import api, { fmtDate, money, shortId } from '../../api.js';
import Stat from '../../components/Stat.jsx';
import StatusBadge from '../../components/StatusBadge.jsx';
import Loader from '../../components/Loader.jsx';

export default function SellerEarnings() {
  const [d, setD] = useState(null);
  useEffect(() => { api.get('/seller/earnings').then((r) => setD(r.data)); }, []);
  if (!d) return <Loader />;
  return (
    <>
      <h4 className="mb-3">Earnings & payouts</h4>
      <div className="row">
        <Stat label="Pending payout" value={money(d.pending)} variant="warning" />
        <Stat label="Paid out" value={money(d.paid)} variant="success" />
        <Stat label="Commission deducted" value={money(d.commission)} variant="danger" />
      </div>
      <div className="table-responsive card"><table className="table mb-0">
        <thead><tr><th>Date</th><th>Order</th><th>Gross</th><th>Commission</th><th>Net</th><th>Status</th></tr></thead>
        <tbody>
          {d.payouts.map((p) => (
            <tr key={p._id}><td>{fmtDate(p.createdAt)}</td><td>#{shortId(p.order?._id || p.order)}</td><td>{money(p.gross)}</td>
              <td>{money(p.commission)} ({p.commissionRate}%)</td><td className="fw-bold">{money(p.amount)}</td><td><StatusBadge status={p.status} /></td></tr>
          ))}
          {d.payouts.length === 0 && <tr><td colSpan="6" className="text-center text-muted py-4">No earnings yet. Earnings appear once orders are delivered.</td></tr>}
        </tbody>
      </table></div>
    </>
  );
}
