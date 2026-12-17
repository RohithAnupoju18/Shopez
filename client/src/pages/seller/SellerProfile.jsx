import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import api, { errMsg } from '../../api.js';
import StatusBadge from '../../components/StatusBadge.jsx';
import Loader from '../../components/Loader.jsx';

export default function SellerProfile() {
  const [s, setS] = useState(null);
  useEffect(() => { api.get('/seller/profile').then((r) => setS({ ...r.data, bankAccount: r.data.bankAccount || {} })); }, []);
  if (!s) return <Loader />;
  const save = async (e) => {
    e.preventDefault();
    try { await api.put('/seller/profile', s); toast.success('Shop profile saved'); } catch (err) { toast.error(errMsg(err)); }
  };
  const bank = (k) => (e) => setS({ ...s, bankAccount: { ...s.bankAccount, [k]: e.target.value } });
  return (
    <form className="card" style={{ maxWidth: 640 }} onSubmit={save}><div className="card-body">
      <h4>Shop profile <StatusBadge status={s.status} /></h4>
      <label className="form-label small mt-2">Shop name</label>
      <input className="form-control mb-2" value={s.shopName} onChange={(e) => setS({ ...s, shopName: e.target.value })} required />
      <label className="form-label small">Description</label>
      <textarea className="form-control mb-3" rows="3" value={s.description || ''} onChange={(e) => setS({ ...s, description: e.target.value })} />
      <h6>Bank details (for payouts)</h6>
      <input className="form-control mb-2" placeholder="Account holder" value={s.bankAccount.holder || ''} onChange={bank('holder')} />
      <input className="form-control mb-2" placeholder="Account number" value={s.bankAccount.number || ''} onChange={bank('number')} />
      <input className="form-control mb-3" placeholder="IFSC" value={s.bankAccount.ifsc || ''} onChange={bank('ifsc')} />
      <button className="btn btn-dark">Save</button>
    </div></form>
  );
}
