import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import api, { errMsg } from '../../api.js';
import Loader from '../../components/Loader.jsx';

export default function AdminBanners() {
  const [banners, setBanners] = useState(null);
  const [form, setForm] = useState({ title: '', subtitle: '', image: '', link: '/products' });
  const load = () => api.get('/admin/banners').then((r) => setBanners(r.data));
  useEffect(() => { load(); }, []);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const add = async (e) => {
    e.preventDefault();
    try { await api.post('/admin/banners', form); setForm({ title: '', subtitle: '', image: '', link: '/products' }); load(); toast.success('Banner added'); } catch (err) { toast.error(errMsg(err)); }
  };
  if (!banners) return <Loader />;
  return (
    <>
      <h4 className="mb-3">Banners</h4>
      <form className="card mb-4" onSubmit={add}><div className="card-body row g-2">
        <div className="col-md-3"><input className="form-control" placeholder="Title" value={form.title} onChange={set('title')} required /></div>
        <div className="col-md-3"><input className="form-control" placeholder="Subtitle" value={form.subtitle} onChange={set('subtitle')} /></div>
        <div className="col-md-4"><input className="form-control" placeholder="Image URL" value={form.image} onChange={set('image')} required /></div>
        <div className="col-md-2"><button className="btn btn-warning w-100">Add</button></div>
      </div></form>
      <div className="row g-3">
        {banners.map((b) => (
          <div className="col-md-4" key={b._id}><div className="card">
            <img src={b.image} className="card-img-top" style={{ height: 140, objectFit: 'cover' }} alt="" />
            <div className="card-body"><strong>{b.title}</strong><div className="small text-muted">{b.subtitle}</div>
              <div className="mt-2 d-flex gap-2">
                <button className="btn btn-sm btn-outline-secondary" onClick={async () => { await api.put(`/admin/banners/${b._id}`, { isActive: !b.isActive }); load(); }}>{b.isActive ? 'Disable' : 'Enable'}</button>
                <button className="btn btn-sm btn-outline-danger" onClick={async () => { await api.delete(`/admin/banners/${b._id}`); load(); }}>Delete</button>
              </div></div>
          </div></div>
        ))}
      </div>
    </>
  );
}
