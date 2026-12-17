import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import api, { errMsg } from '../../api.js';
import StatusBadge from '../../components/StatusBadge.jsx';
import Loader from '../../components/Loader.jsx';

export default function AdminSellers() {
  const [sellers, setSellers] = useState(null);
  const [rates, setRates] = useState({});
  const load = () => api.get('/admin/sellers').then((r) => setSellers(r.data));
  useEffect(() => { load(); }, []);

  const update = async (id, body, msg) => {
    try { await api.put(`/admin/sellers/${id}`, body); toast.success(msg); load(); } catch (e) { toast.error(errMsg(e)); }
  };
  if (!sellers) return <Loader />;
  return (
    <>
      <h4 className="mb-3">Sellers</h4>
      <div className="table-responsive card"><table className="table align-middle mb-0">
        <thead><tr><th>Shop</th><th>Owner</th><th>Status</th><th>Commission %</th><th></th></tr></thead>
        <tbody>
          {sellers.map((s) => (
            <tr key={s._id}>
              <td>{s.shopName}</td><td>{s.user?.name}<div className="small text-muted">{s.user?.email}</div></td><td><StatusBadge status={s.status} /></td>
              <td style={{ width: 200 }}>
                <div className="input-group input-group-sm">
                  <input type="number" min="0" max="100" className="form-control" placeholder="Global" value={rates[s._id] ?? (s.commissionRate ?? '')} onChange={(e) => setRates({ ...rates, [s._id]: e.target.value })} />
                  <button className="btn btn-outline-dark" onClick={() => update(s._id, { commissionRate: rates[s._id] ?? s.commissionRate ?? '' }, 'Commission saved')}>Save</button>
                </div>
              </td>
              <td className="text-end text-nowrap">
                {s.status !== 'approved' && <button className="btn btn-sm btn-success me-1" onClick={() => update(s._id, { status: 'approved' }, 'Seller approved')}>Approve</button>}
                {s.status !== 'rejected' && <button className="btn btn-sm btn-outline-danger" onClick={() => update(s._id, { status: 'rejected' }, 'Seller rejected')}>Reject</button>}
              </td>
            </tr>
          ))}
        </tbody>
      </table></div>
    </>
  );
}
