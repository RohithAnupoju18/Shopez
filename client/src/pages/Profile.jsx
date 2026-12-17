import { useState } from 'react';
import { toast } from 'react-toastify';
import api, { errMsg } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import AddressForm from '../components/AddressForm.jsx';

export default function Profile() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({ name: user.name, phone: user.phone || '' });
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [adding, setAdding] = useState(false);

  const saveProfile = async (e) => {
    e.preventDefault();
    try { const { data } = await api.put('/auth/me', form); setUser(data); toast.success('Profile updated'); } catch (err) { toast.error(errMsg(err)); }
  };
  const changePw = async (e) => {
    e.preventDefault();
    try { await api.put('/auth/password', pw); setPw({ currentPassword: '', newPassword: '' }); toast.success('Password changed'); } catch (err) { toast.error(errMsg(err)); }
  };
  const addAddress = async (a) => { const { data } = await api.post('/auth/addresses', a); setUser({ ...user, addresses: data }); setAdding(false); toast.success('Address added'); };
  const removeAddress = async (id) => { const { data } = await api.delete(`/auth/addresses/${id}`); setUser({ ...user, addresses: data }); };
  const makeDefault = async (id) => { const { data } = await api.put(`/auth/addresses/${id}`, { isDefault: true }); setUser({ ...user, addresses: data }); };

  return (
    <div className="container py-4">
      <h4 className="mb-3">My profile</h4>
      <div className="row g-4">
        <div className="col-lg-6">
          <form className="card mb-3" onSubmit={saveProfile}><div className="card-body">
            <h6>Personal details</h6>
            <label className="form-label small">Email</label><input className="form-control mb-2" value={user.email} disabled />
            <label className="form-label small">Name</label><input className="form-control mb-2" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            <label className="form-label small">Phone</label><input type="tel" inputMode="numeric" pattern="[6-9][0-9]{9}" maxLength="10" title="Enter a valid 10-digit Indian mobile number" className="form-control mb-3" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} required />
            <button className="btn btn-dark btn-sm">Save</button>
          </div></form>
          <form className="card" onSubmit={changePw}><div className="card-body">
            <h6>Change password</h6>
            <input type="password" className="form-control mb-2" placeholder="Current password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} required />
            <input type="password" className="form-control mb-3" placeholder="New password (min 6)" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} required />
            <button className="btn btn-dark btn-sm">Update password</button>
          </div></form>
        </div>
        {user.role === 'customer' && (
          <div className="col-lg-6">
            <div className="card"><div className="card-body">
              <h6>Saved addresses</h6>
              {user.addresses.map((a) => (
                <div className="border rounded p-2 mb-2" key={a._id}>
                  <strong>{a.label}</strong> {a.isDefault && <span className="badge bg-success">Default</span>}
                  <div className="small">{a.name}, {a.line1}, {a.city}, {a.state} - {a.pincode} · {a.phone}</div>
                  <div className="mt-1">
                    {!a.isDefault && <button className="btn btn-link btn-sm p-0 me-3" onClick={() => makeDefault(a._id)}>Make default</button>}
                    <button className="btn btn-link btn-sm text-danger p-0" onClick={() => removeAddress(a._id)}>Delete</button>
                  </div>
                </div>
              ))}
              {adding ? <AddressForm onSave={addAddress} onCancel={() => setAdding(false)} /> : <button className="btn btn-outline-dark btn-sm" onClick={() => setAdding(true)}>+ Add address</button>}
            </div></div>
          </div>
        )}
      </div>
    </div>
  );
}
