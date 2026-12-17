import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { fmtDate } from '../api.js';
import { useShop } from '../context/ShopContext.jsx';
import Loader from '../components/Loader.jsx';

export default function Notifications() {
  const [data, setData] = useState(null);
  const { loadUnread } = useShop();
  const navigate = useNavigate();
  const load = () => api.get('/notifications').then((r) => { setData(r.data); loadUnread(); });
  useEffect(() => { load(); }, []); // eslint-disable-line

  const open = async (n) => {
    if (!n.read) await api.put(`/notifications/${n._id}/read`);
    loadUnread();
    if (n.link) navigate(n.link); else load();
  };

  if (!data) return <Loader />;
  return (
    <div className="container py-4" style={{ maxWidth: 800 }}>
      <div className="d-flex justify-content-between mb-3">
        <h4>Notifications</h4>
        <button className="btn btn-sm btn-outline-dark" onClick={async () => { await api.put('/notifications/read-all'); load(); }}>Mark all as read</button>
      </div>
      {data.items.length === 0 && <div className="alert alert-light">No notifications.</div>}
      <div className="list-group">
        {data.items.map((n) => (
          <button key={n._id} className={`list-group-item list-group-item-action ${n.read ? '' : 'fw-semibold bg-warning-subtle'}`} onClick={() => open(n)}>
            <div>{n.title}</div><div className="small text-muted">{n.message}</div><div className="small text-muted">{fmtDate(n.createdAt)}</div>
          </button>
        ))}
      </div>
    </div>
  );
}
