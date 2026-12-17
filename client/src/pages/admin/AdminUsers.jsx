import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import api, { errMsg, fmtDate } from '../../api.js';
import Loader from '../../components/Loader.jsx';

export default function AdminUsers() {
  const [users, setUsers] = useState(null);
  const [role, setRole] = useState('');
  const [search, setSearch] = useState('');
  const load = () => api.get('/admin/users', { params: { role, search } }).then((r) => setUsers(r.data));
  useEffect(() => { load(); }, [role]); // eslint-disable-line

  const toggle = async (u) => {
    try { await api.put(`/admin/users/${u._id}/active`, { isActive: !u.isActive }); toast.success(u.isActive ? 'User deactivated' : 'User activated'); load(); }
    catch (e) { toast.error(errMsg(e)); }
  };
  if (!users) return <Loader />;
  return (
    <>
      <div className="d-flex justify-content-between mb-3 flex-wrap gap-2">
        <h4>Users</h4>
        <div className="d-flex gap-2">
          <input className="form-control" placeholder="Search name/email" value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && load()} />
          <select className="form-select" value={role} onChange={(e) => setRole(e.target.value)}>
            <option value="">All roles</option><option value="customer">Customers</option><option value="seller">Sellers</option><option value="delivery">Delivery</option><option value="admin">Admins</option>
          </select>
        </div>
      </div>
      <div className="table-responsive card"><table className="table align-middle mb-0">
        <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th><th>Status</th><th></th></tr></thead>
        <tbody>
          {users.map((u) => (
            <tr key={u._id}><td>{u.name}</td><td>{u.email}</td><td className="text-capitalize">{u.role}</td><td>{fmtDate(u.createdAt)}</td>
              <td>{u.isActive ? <span className="badge bg-success">Active</span> : <span className="badge bg-secondary">Inactive</span>}</td>
              <td className="text-end">{u.role !== 'admin' && <button className={`btn btn-sm ${u.isActive ? 'btn-outline-danger' : 'btn-outline-success'}`} onClick={() => toggle(u)}>{u.isActive ? 'Deactivate' : 'Activate'}</button>}</td></tr>
          ))}
        </tbody>
      </table></div>
    </>
  );
}
