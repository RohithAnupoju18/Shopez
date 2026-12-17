import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api.js';
import ProductCard from '../components/ProductCard.jsx';
import Loader from '../components/Loader.jsx';

export default function Home() {
  const [banners, setBanners] = useState([]);
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState(null);

  useEffect(() => {
    api.get('/banners').then((r) => setBanners(r.data));
    api.get('/categories').then((r) => setCategories(r.data));
    api.get('/products?limit=8&sort=newest').then((r) => setProducts(r.data.products));
  }, []);

  return (
    <div className="container py-3">
      {banners.length > 0 && (
        <div id="heroCarousel" className="carousel slide mb-4 rounded overflow-hidden" data-bs-ride="carousel">
          <div className="carousel-inner">
            {banners.map((b, i) => (
              <div key={b._id} className={`carousel-item ${i === 0 ? 'active' : ''}`}>
                <img src={b.image} className="d-block w-100 hero-img" alt={b.title} />
                <div className="carousel-caption text-start">
                  <h2 className="fw-bold">{b.title}</h2><p>{b.subtitle}</p>
                  <Link to={b.link || '/products'} className="btn btn-warning">Shop now</Link>
                </div>
              </div>
            ))}
          </div>
          <button className="carousel-control-prev" data-bs-target="#heroCarousel" data-bs-slide="prev"><span className="carousel-control-prev-icon" /></button>
          <button className="carousel-control-next" data-bs-target="#heroCarousel" data-bs-slide="next"><span className="carousel-control-next-icon" /></button>
        </div>
      )}

      <h5 className="mb-3">Shop by category</h5>
      <div className="d-flex flex-wrap gap-2 mb-4">
        {categories.map((c) => <Link key={c._id} to={`/products?category=${c._id}`} className="btn btn-outline-dark">{c.name}</Link>)}
      </div>

      <h5 className="mb-3">New arrivals</h5>
      {!products ? <Loader /> : (
        <div className="row g-3">
          {products.map((p) => <div className="col-6 col-md-4 col-lg-3" key={p._id}><ProductCard product={p} /></div>)}
        </div>
      )}
    </div>
  );
}
