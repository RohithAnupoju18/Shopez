import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import { errMsg } from '../api.js';
import { useAuth, homePathFor } from '../context/AuthContext.jsx';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: '', password: '' });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const user = await login(form.email, form.password);
      toast.success(`Welcome back, ${user.name}!`);
      navigate(user.role === 'customer' ? location.state?.from || '/' : homePathFor(user.role), { replace: true });
    } catch (err) { toast.error(errMsg(err)); } finally { setBusy(false); }
  };

  return (
    <div className="container py-5" style={{ maxWidth: 420 }}>
      <div className="card shadow-sm"><div className="card-body p-4">
        <h4 className="mb-3">Login to ShopEZ</h4>
        <form onSubmit={submit}>
          <input type="email" className="form-control mb-3" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          <input type="password" className="form-control mb-3" placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
          <button className="btn btn-warning w-100" disabled={busy}>{busy ? 'Signing in...' : 'Login'}</button>
        </form>
        <p className="mt-3 mb-0 small">New here? <Link to="/register">Create an account</Link></p>
      </div></div>
    </div>
  );
}
