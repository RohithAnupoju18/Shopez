import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import api, { errMsg, money } from '../../api.js';
import Loader from '../../components/Loader.jsx';

export default function AdminCatalog() {
  const [cats, setCats] = useState([]);
  const [products, setProducts] = useState(null);
  const [name, setName] = useState('');
  const [search, setSearch] = useState('');

  const loadCats = () => api.get('/admin/categories').then((r) => setCats(r.data));
  const loadProducts = () => api.get('/admin/products', { params: { search } }).then((r) => setProducts(r.data));
  useEffect(() => { loadCats(); loadProducts(); }, []); // eslint-disable-line

  const addCat = async (e) => {
    e.preventDefault();
    try { await api.post('/admin/categories', { name }); setName(''); loadCats(); toast.success('Category added'); } catch (err) { toast.error(errMsg(err)); }
  };
  const toggleCat = async (c) => { await api.put(`/admin/categories/${c._id}`, { isActive: !c.isActive }); loadCats(); };
  const delCat = async (c) => { try { await api.delete(`/admin/categories/${c._id}`); loadCats(); } catch (err) { toast.error(errMsg(err)); } };
  const renameCat = async (c) => { const n = window.prompt('New name', c.name); if (n) { try { await api.put(`/admin/categories/${c._id}`, { name: n }); loadCats(); } catch (err) { toast.error(errMsg(err)); } } };
  const toggleProduct = async (p) => { await api.put(`/admin/products/${p._id}/active`, { isActive: !p.isActive }); loadProducts(); };

  return (
    <>
      <h4 className="mb-3">Categories</h4>
      <form className="input-group mb-3" style={{ maxWidth: 420 }} onSubmit={addCat}>
        <input className="form-control" placeholder="New category name" value={name} onChange={(e) => setName(e.target.value)} required />
        <button className="btn btn-warning">Add</button>
      </form>
      <div className="table-responsive card mb-4"><table className="table align-middle mb-0">
        <tbody>
          {cats.map((c) => (
            <tr key={c._id}><td>{c.name}</td><td>{c.isActive ? <span className="badge bg-success">Active</span> : <span className="badge bg-secondary">Inactive</span>}</td>
              <td className="text-end text-nowrap">
                <button className="btn btn-sm btn-outline-dark me-1" onClick={() => renameCat(c)}>Rename</button>
                <button className="btn btn-sm btn-outline-secondary me-1" onClick={() => toggleCat(c)}>{c.isActive ? 'Deactivate' : 'Activate'}</button>
                <button className="btn btn-sm btn-outline-danger" onClick={() => delCat(c)}>Delete</button>
              </td></tr>
          ))}
        </tbody>
      </table></div>

      <div className="d-flex justify-content-between mb-3"><h4>All products</h4>
        <input className="form-control w-auto" placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && loadProducts()} /></div>
      {!products ? <Loader /> : (
        <div className="table-responsive card"><table className="table align-middle mb-0">
          <thead><tr><th>Product</th><th>Seller</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th></th></tr></thead>
          <tbody>
            {products.map((p) => (
              <tr key={p._id}><td>{p.name}</td><td>{p.seller?.name}</td><td>{p.category?.name}</td><td>{money(p.price)}</td><td>{p.stock}</td>
                <td>{p.isActive ? <span className="badge bg-success">Active</span> : <span className="badge bg-secondary">Hidden</span>}</td>
                <td className="text-end"><button className="btn btn-sm btn-outline-secondary" onClick={() => toggleProduct(p)}>{p.isActive ? 'Hide' : 'Show'}</button></td></tr>
            ))}
          </tbody>
        </table></div>
      )}
    </>
  );
}
