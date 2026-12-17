import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import api, { errMsg, fmtDate, money, shortId } from '../../api.js';
import StatusBadge from '../../components/StatusBadge.jsx';
import Loader from '../../components/Loader.jsx';

export default function AdminFinance() {
  const [settings, setSettings] = useState(null);
  const [payouts, setPayouts] = useState(null);
  const loadPayouts = () => api.get('/admin/payouts').then((r) => setPayouts(r.data));
  useEffect(() => { api.get('/admin/settings').then((r) => setSettings(r.data)); loadPayouts(); }, []);

  const save = async (e) => {
    e.preventDefault();
    try { const { data } = await api.put('/admin/settings', settings); setSettings(data); toast.success('Platform settings saved'); } catch (err) { toast.error(errMsg(err)); }
  };
  const pay = async (p) => { try { await api.put(`/admin/payouts/${p._id}/pay`); toast.success('Marked as paid'); loadPayouts(); } catch (err) { toast.error(errMsg(err)); } };
  const set = (k) => (e) => setSettings({ ...settings, [k]: e.target.value });

  if (!settings || !payouts) return <Loader />;
  return (
    <>
      <h4 className="mb-3">Platform settings</h4>
      <form className="card mb-4" onSubmit={save}><div className="card-body row g-3">
        <div className="col-md-3"><label className="form-label small">Store name</label><input className="form-control" value={settings.storeName} onChange={set('storeName')} /></div>
        <div className="col-md-2"><label className="form-label small">Commission %</label><input type="number" min="0" max="100" className="form-control" value={settings.commissionRate} onChange={set('commissionRate')} /></div>
        <div className="col-md-2"><label className="form-label small">Shipping fee (₹)</label><input type="number" min="0" className="form-control" value={settings.shippingFee} onChange={set('shippingFee')} /></div>
        <div className="col-md-3"><label className="form-label small">Free shipping above (₹)</label><input type="number" min="0" className="form-control" value={settings.freeShippingThreshold} onChange={set('freeShippingThreshold')} /></div>
        <div className="col-md-2"><label className="form-label small">Return window (days)</label><input type="number" min="0" className="form-control" value={settings.returnWindowDays} onChange={set('returnWindowDays')} /></div>
        <div className="col-12"><button className="btn btn-dark">Save settings</button></div>
      </div></form>

      <h4 className="mb-3">Seller payouts</h4>
      <div className="table-responsive card"><table className="table align-middle mb-0">
        <thead><tr><th>Date</th><th>Seller</th><th>Order</th><th>Gross</th><th>Commission</th><th>Net payable</th><th>Status</th><th></th></tr></thead>
        <tbody>
          {payouts.map((p) => (
            <tr key={p._id}><td>{fmtDate(p.createdAt)}</td><td>{p.seller?.name}</td><td>#{shortId(p.order?._id || p.order)}</td><td>{money(p.gross)}</td>
              <td>{money(p.commission)} ({p.commissionRate}%)</td><td className="fw-bold">{money(p.amount)}</td><td><StatusBadge status={p.status} /></td>
              <td className="text-end">{p.status === 'pending' && <button className="btn btn-sm btn-success" onClick={() => pay(p)}>Mark paid</button>}</td></tr>
          ))}
          {payouts.length === 0 && <tr><td colSpan="8" className="text-center text-muted py-3">No payouts yet.</td></tr>}
        </tbody>
      </table></div>
    </>
  );
}
