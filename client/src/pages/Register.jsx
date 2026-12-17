import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { errMsg } from '../api.js';
import { useAuth, homePathFor } from '../context/AuthContext.jsx';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', role: 'customer', shopName: '' });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const user = await register(form);
      toast.success('Account created!');
      if (user.role === 'seller') toast.info('Your seller account needs admin approval before you can list products.');
      navigate(homePathFor(user.role), { replace: true });
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <div className="container py-5" style={{ maxWidth: 480 }}>
      <div className="card shadow-sm"><div className="card-body p-4">
        <h4 className="mb-3">Create your account</h4>
        <form onSubmit={submit}>
          <select className="form-select mb-3" value={form.role} onChange={set('role')}>
            <option value="customer">I want to shop (Customer)</option>
            <option value="seller">I want to sell (Seller)</option>
            <option value="delivery">I want to deliver (Delivery partner)</option>
          </select>
          <input className="form-control mb-3" placeholder="Full name" value={form.name} onChange={set('name')} required />
          <input type="email" className="form-control mb-3" placeholder="Email" value={form.email} onChange={set('email')} required />
          <input type="tel" inputMode="numeric" pattern="[6-9][0-9]{9}" maxLength="10" title="Enter a valid 10-digit Indian mobile number" className="form-control mb-3" placeholder="10-digit mobile number" value={form.phone} onChange={set('phone')} required />
          {form.role === 'seller' && <input className="form-control mb-3" placeholder="Shop name" value={form.shopName} onChange={set('shopName')} required />}
          <input type="password" className="form-control mb-3" placeholder="Password (min 6 characters)" minLength={6} value={form.password} onChange={set('password')} required />
          <button className="btn btn-warning w-100" disabled={busy}>{busy ? 'Creating...' : 'Sign up'}</button>
        </form>
        <p className="mt-3 mb-0 small">Already registered? <Link to="/login">Login</Link></p>
      </div></div>
    </div>
  );
}
