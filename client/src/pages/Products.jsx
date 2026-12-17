import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import api from '../api.js';
import ProductCard from '../components/ProductCard.jsx';
import Pagination from '../components/Pagination.jsx';
import Loader from '../components/Loader.jsx';

export default function Products() {
  const [params, setParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [categoriesOpen, setCategoriesOpen] = useState(!params.get('category'));
  const [data, setData] = useState(null);
  const [filters, setFilters] = useState({ minPrice: params.get('minPrice') || '', maxPrice: params.get('maxPrice') || '' });

  const search = params.get('search') || '';
  const category = params.get('category') || '';
  const sort = params.get('sort') || 'newest';
  const inStock = params.get('inStock') || '';
  const page = Number(params.get('page') || 1);
  const minPrice = params.get('minPrice') || '';
  const maxPrice = params.get('maxPrice') || '';

  useEffect(() => { api.get('/categories').then((r) => setCategories(r.data)); }, []);

  useEffect(() => {
    setData(null);
    api.get('/products', { params: { search, category, sort, inStock, page, minPrice, maxPrice, limit: 12 } }).then((r) => setData(r.data));
  }, [search, category, sort, inStock, page, minPrice, maxPrice]);

  const setParam = (key, value) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next);
  };

  const applyPrice = (e) => {
    e.preventDefault();
    const next = new URLSearchParams(params);
    ['minPrice', 'maxPrice'].forEach((k) => (filters[k] ? next.set(k, filters[k]) : next.delete(k)));
    next.delete('page');
    setParams(next);
  };

  const chooseCategory = (id) => {
    setParam('category', id);
    setCategoriesOpen(!id);
  };

  return (
    <div className="container py-3">
      <div className="row">
        <aside className="col-lg-3 mb-3">
          <div className="card"><div className="card-body">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h6 className="mb-0">Categories</h6>
              <button type="button" className="btn btn-link btn-sm p-0" onClick={() => setCategoriesOpen(!categoriesOpen)}>
                {categoriesOpen ? 'Hide' : 'Choose'}
              </button>
            </div>
            {category && !categoriesOpen && (
              <div className="d-flex justify-content-between align-items-center small mb-3">
                <span>Selected: {categories.find((c) => c._id === category)?.name || 'Category'}</span>
                <button type="button" className="btn btn-link btn-sm p-0" onClick={() => chooseCategory('')}>Clear</button>
              </div>
            )}
            {categoriesOpen && <div className="list-group list-group-flush mb-3">
              <button className={`list-group-item list-group-item-action ${!category ? 'active' : ''}`} onClick={() => chooseCategory('')}>All</button>
              {categories.map((c) => (
                <button key={c._id} className={`list-group-item list-group-item-action ${category === c._id ? 'active' : ''}`} onClick={() => chooseCategory(c._id)}>{c.name}</button>
              ))}
            </div>}
            <h6>Price (₹)</h6>
            <form onSubmit={applyPrice} className="d-flex gap-2 mb-3">
              <input type="number" min="0" className="form-control form-control-sm" placeholder="Min" value={filters.minPrice} onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })} />
              <input type="number" min="0" className="form-control form-control-sm" placeholder="Max" value={filters.maxPrice} onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })} />
              <button className="btn btn-sm btn-dark">Go</button>
            </form>
            <div className="form-check">
              <input id="instock" type="checkbox" className="form-check-input" checked={inStock === 'true'} onChange={(e) => setParam('inStock', e.target.checked ? 'true' : '')} />
              <label htmlFor="instock" className="form-check-label">In stock only</label>
            </div>
          </div></div>
        </aside>

        <section className="col-lg-9">
          <div className="d-flex justify-content-between align-items-center mb-3">
            <div>{search && <>Results for <strong>“{search}”</strong> · </>}{data ? `${data.total} products` : ''}</div>
            <select className="form-select w-auto" value={sort} onChange={(e) => setParam('sort', e.target.value)}>
              <option value="newest">Newest</option><option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option><option value="name">Name</option>
            </select>
          </div>
          {!data ? <Loader /> : data.products.length === 0 ? <div className="alert alert-light">No products found.</div> : (
            <div className="row g-3">
              {data.products.map((p) => <div className="col-6 col-md-4" key={p._id}><ProductCard product={p} /></div>)}
            </div>
          )}
          {data && <Pagination page={data.page} pages={data.pages} onChange={(p) => setParam('page', String(p))} />}
        </section>
      </div>
    </div>
  );
}
