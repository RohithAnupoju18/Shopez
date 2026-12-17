import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import api, { errMsg, money } from '../../api.js';
import Loader from '../../components/Loader.jsx';

const empty = { name: '', brand: '', description: '', price: '', mrp: '', stock: 0, reorderPoint: 5, category: '', images: '', variantName: '', variantOptions: '' };

export default function SellerProducts() {
  const [products, setProducts] = useState(null);
  const [categories, setCategories] = useState([]);
  const [form, setForm] = useState(null);
  const [editId, setEditId] = useState(null);
  const [search, setSearch] = useState('');
  const [uploading, setUploading] = useState(false);

  const load = () => api.get('/seller/products', { params: { search } }).then((r) => setProducts(r.data));
  useEffect(() => { load(); api.get('/categories').then((r) => setCategories(r.data)); }, []); // eslint-disable-line

  const openNew = () => { setEditId(null); setForm({ ...empty, category: categories[0]?._id || '' }); };
  const openEdit = (p) => {
    setEditId(p._id);
    setForm({
      name: p.name, brand: p.brand || '', description: p.description, price: p.price, mrp: p.mrp || '', stock: p.stock, reorderPoint: p.reorderPoint,
      category: p.category?._id, images: p.images.join('\n'), variantName: p.variants[0]?.name || '', variantOptions: p.variants[0]?.options.join(', ') || '',
    });
  };

  const submit = async (e) => {
    e.preventDefault();
    const payload = {
      name: form.name, brand: form.brand, description: form.description, price: Number(form.price), mrp: form.mrp ? Number(form.mrp) : undefined,
      reorderPoint: Number(form.reorderPoint), category: form.category,
      images: form.images.split('\n').map((s) => s.trim()).filter(Boolean),
      variants: form.variantName && form.variantOptions ? [{ name: form.variantName, options: form.variantOptions.split(',').map((s) => s.trim()).filter(Boolean) }] : [],
    };
    try {
      if (editId) await api.put(`/seller/products/${editId}`, payload);
      else await api.post('/seller/products', { ...payload, stock: Number(form.stock) });
      toast.success(editId ? 'Product updated' : 'Product added');
      setForm(null); load();
    } catch (err) { toast.error(errMsg(err)); }
  };

  const toggle = async (p) => { await api.put(`/seller/products/${p._id}`, { isActive: !p.isActive }); load(); };
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const uploadJson = async (e) => {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const productsToUpload = JSON.parse(await file.text());
      if (!Array.isArray(productsToUpload)) throw new Error('The JSON file must contain an array of products.');
      const { data } = await api.post('/seller/products/bulk', { products: productsToUpload });
      toast.success(`${data.created} products uploaded`);
      await load();
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      input.value = '';
      setUploading(false);
    }
  };

  const downloadTemplate = () => {
    const template = [{
      name: 'Product name',
      brand: 'Brand',
      description: 'Product description',
      price: 100,
      mrp: 120,
      images: ['https://example.com/product.jpg'],
      variants: [],
      sku: 'YOUR-UNIQUE-SKU',
      stock: 10,
      reorderPoint: 5,
      category: categories[0]._id,
    }];
    const url = URL.createObjectURL(new Blob([JSON.stringify(template, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'shopez-products-template.json';
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  };

  if (!products) return <Loader />;
  return (
    <>
      <div className="d-flex justify-content-between mb-3 flex-wrap gap-2">
        <h4>My products</h4>
        <div className="d-flex gap-2">
          <input className="form-control" placeholder="Search..." value={search} onChange={(e) => setSearch(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && load()} />
          <label className={`btn btn-outline-dark text-nowrap mb-0 ${uploading ? 'disabled' : ''}`}>
            {uploading ? 'Uploading…' : 'Upload JSON'}
            <input type="file" accept=".json,application/json" hidden disabled={uploading} onChange={uploadJson} />
          </label>
          <button type="button" className="btn btn-outline-secondary text-nowrap" disabled={!categories.length} onClick={downloadTemplate}>JSON template</button>
          <button className="btn btn-warning text-nowrap" onClick={openNew}>+ Add product</button>
        </div>
      </div>
      <details className="small text-muted mb-3">
        <summary>Bulk upload format</summary>
        <p className="mt-2 mb-1">Upload a JSON array with each product’s name, unique SKU, numeric price, stock, and category ID or exact category name.</p>
        <ul className="mb-1">{categories.map((c) => <li key={c._id}>{c.name}: <code>{c._id}</code></li>)}</ul>
        <p className="mb-0">Each product is added to your seller account. Uploads are limited to 500 products per file; duplicate SKUs are rejected.</p>
      </details>

      {form && (
        <form className="card mb-4" onSubmit={submit}><div className="card-body">
          <h6>{editId ? 'Edit product' : 'New product'}</h6>
          <div className="row g-2">
            <div className="col-md-6"><input className="form-control" placeholder="Product name" value={form.name} onChange={set('name')} required /></div>
            <div className="col-md-3"><input className="form-control" placeholder="Brand" value={form.brand} onChange={set('brand')} /></div>
            <div className="col-md-3">
              <select className="form-select" value={form.category} onChange={set('category')} required>
                <option value="">Category</option>{categories.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
              </select>
            </div>
            <div className="col-md-3"><input type="number" min="0" className="form-control" placeholder="Price (₹)" value={form.price} onChange={set('price')} required /></div>
            <div className="col-md-3"><input type="number" min="0" className="form-control" placeholder="MRP (₹)" value={form.mrp} onChange={set('mrp')} /></div>
            {!editId && <div className="col-md-3"><input type="number" min="0" className="form-control" placeholder="Initial stock" value={form.stock} onChange={set('stock')} /></div>}
            <div className="col-md-3"><input type="number" min="0" className="form-control" placeholder="Reorder point" value={form.reorderPoint} onChange={set('reorderPoint')} /></div>
            <div className="col-12"><textarea className="form-control" rows="2" placeholder="Description" value={form.description} onChange={set('description')} /></div>
            <div className="col-md-6"><textarea className="form-control" rows="3" placeholder="Image URLs (one per line)" value={form.images} onChange={set('images')} /></div>
            <div className="col-md-3"><input className="form-control" placeholder="Variant name (e.g. Size)" value={form.variantName} onChange={set('variantName')} /></div>
            <div className="col-md-3"><input className="form-control" placeholder="Options: S, M, L" value={form.variantOptions} onChange={set('variantOptions')} /></div>
          </div>
          <div className="mt-3 d-flex gap-2">
            <button className="btn btn-dark">{editId ? 'Update' : 'Create'}</button>
            <button type="button" className="btn btn-outline-secondary" onClick={() => setForm(null)}>Cancel</button>
          </div>
        </div></form>
      )}

      <div className="table-responsive card"><table className="table table-hover align-middle mb-0">
        <thead><tr><th></th><th>Name</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th></th></tr></thead>
        <tbody>
          {products.map((p) => (
            <tr key={p._id}>
              <td><img src={p.images[0]} width="44" height="44" className="rounded" style={{ objectFit: 'cover' }} alt="" /></td>
              <td>{p.name}<div className="small text-muted">{p.brand}</div></td>
              <td>{p.category?.name}</td><td>{money(p.price)}</td>
              <td className={p.stock <= p.reorderPoint ? 'text-danger fw-bold' : ''}>{p.stock}</td>
              <td>{p.isActive ? <span className="badge bg-success">Active</span> : <span className="badge bg-secondary">Inactive</span>}</td>
              <td className="text-end text-nowrap">
                <button className="btn btn-sm btn-outline-dark me-1" onClick={() => openEdit(p)}>Edit</button>
                <button className="btn btn-sm btn-outline-secondary" onClick={() => toggle(p)}>{p.isActive ? 'Deactivate' : 'Activate'}</button>
              </td>
            </tr>
          ))}
          {products.length === 0 && <tr><td colSpan="7" className="text-center text-muted py-4">No products yet.</td></tr>}
        </tbody>
      </table></div>
    </>
  );
}
