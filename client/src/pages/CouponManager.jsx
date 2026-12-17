import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import api, { errMsg, money } from '../api.js';
import Loader from '../components/Loader.jsx';

const localDateTime = (date) => {
  const adjusted = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return adjusted.toISOString().slice(0, 16);
};

const initialForm = () => ({
  code: '',
  discountType: 'percentage',
  discountValue: '',
  minimumOrder: 0,
  maxDiscount: '',
  startsAt: localDateTime(new Date()),
  expiresAt: localDateTime(new Date(Date.now() + 7 * 86400000)),
  usageLimit: '',
});

export default function CouponManager({ role }) {
  const [coupons, setCoupons] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [busy, setBusy] = useState(false);

  const load = () => api.get('/coupons/manage').then((r) => setCoupons(r.data));
  useEffect(() => { load(); }, []); // eslint-disable-line

  const set = (key) => (e) => setForm((current) => ({ ...current, [key]: e.target.value }));

  const create = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post('/coupons/manage', {
        ...form,
        code: form.code.trim().toUpperCase(),
        discountValue: Number(form.discountValue),
        minimumOrder: Number(form.minimumOrder),
        maxDiscount: form.discountType === 'percentage' && form.maxDiscount !== '' ? Number(form.maxDiscount) : null,
        startsAt: new Date(form.startsAt).toISOString(),
        expiresAt: new Date(form.expiresAt).toISOString(),
        usageLimit: form.usageLimit === '' ? null : Number(form.usageLimit),
      });
      setForm(initialForm());
      await load();
      toast.success('Coupon issued');
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (coupon) => {
    try {
      await api.put(`/coupons/manage/${coupon._id}/active`, { isActive: !coupon.isActive });
      await load();
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  if (!coupons) return <Loader />;
  const title = role === 'admin' ? 'Platform coupons' : 'Seller coupons';

  return (
    <>
      <h4 className="mb-3">{title}</h4>
      <p className="text-muted">
        {role === 'admin'
          ? 'Platform coupons apply to the eligible items in any customer order.'
          : 'Your coupons apply only to products sold by your shop.'}
      </p>

      <form className="card mb-4" onSubmit={create}>
        <div className="card-body">
          <h6>Issue a coupon</h6>
          <div className="row g-2">
            <div className="col-md-3">
              <label className="form-label small">Coupon code</label>
              <input className="form-control text-uppercase" placeholder="SAVE10" value={form.code} onChange={set('code')} pattern="[A-Za-z0-9][A-Za-z0-9_-]{2,31}" maxLength="32" required />
            </div>
            <div className="col-md-3">
              <label className="form-label small">Discount type</label>
              <select className="form-select" value={form.discountType} onChange={set('discountType')}>
                <option value="percentage">Percentage</option>
                <option value="fixed">Fixed amount (₹)</option>
              </select>
            </div>
            <div className="col-md-3">
              <label className="form-label small">Discount {form.discountType === 'percentage' ? '(%)' : '(₹)'}</label>
              <input type="number" min="0.01" max={form.discountType === 'percentage' ? 100 : undefined} step="0.01" className="form-control" value={form.discountValue} onChange={set('discountValue')} required />
            </div>
            <div className="col-md-3">
              <label className="form-label small">Minimum eligible spend (₹)</label>
              <input type="number" min="0" step="0.01" className="form-control" value={form.minimumOrder} onChange={set('minimumOrder')} required />
            </div>
            {form.discountType === 'percentage' && <div className="col-md-3">
              <label className="form-label small">Maximum discount (₹, optional)</label>
              <input type="number" min="0.01" step="0.01" className="form-control" value={form.maxDiscount} onChange={set('maxDiscount')} />
            </div>}
            <div className="col-md-3">
              <label className="form-label small">Starts at</label>
              <input type="datetime-local" className="form-control" value={form.startsAt} onChange={set('startsAt')} required />
            </div>
            <div className="col-md-3">
              <label className="form-label small">Expires at</label>
              <input type="datetime-local" className="form-control" value={form.expiresAt} onChange={set('expiresAt')} required />
            </div>
            <div className="col-md-3">
              <label className="form-label small">Usage limit (optional)</label>
              <input type="number" min="1" step="1" className="form-control" value={form.usageLimit} onChange={set('usageLimit')} placeholder="Unlimited" />
            </div>
          </div>
          <button className="btn btn-warning mt-3" disabled={busy}>{busy ? 'Issuing…' : 'Issue coupon'}</button>
        </div>
      </form>

      <div className="table-responsive card">
        <table className="table align-middle mb-0">
          <thead><tr><th>Code</th><th>Discount</th><th>Minimum</th><th>Expires</th><th>Uses</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {coupons.map((coupon) => (
              <tr key={coupon._id}>
                <td className="fw-semibold">{coupon.code}{role === 'admin' && coupon.seller?.name && <div className="small text-muted">{coupon.seller.name}</div>}</td>
                <td>{coupon.discountType === 'percentage' ? `${coupon.discountValue}%` : money(coupon.discountValue)}{coupon.maxDiscount != null && <div className="small text-muted">max {money(coupon.maxDiscount)}</div>}</td>
                <td>{money(coupon.minimumOrder)}</td>
                <td>{new Date(coupon.expiresAt).toLocaleString()}</td>
                <td>{coupon.usageCount}{coupon.usageLimit != null ? ` / ${coupon.usageLimit}` : ' / ∞'}</td>
                <td><span className={`badge ${coupon.isActive ? 'bg-success' : 'bg-secondary'}`}>{coupon.isActive ? 'Active' : 'Inactive'}</span></td>
                <td><button className="btn btn-sm btn-outline-secondary" onClick={() => toggle(coupon)}>{coupon.isActive ? 'Deactivate' : 'Activate'}</button></td>
              </tr>
            ))}
            {coupons.length === 0 && <tr><td colSpan="7" className="text-center text-muted py-4">No coupons issued yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
