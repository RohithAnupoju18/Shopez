import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api, { money } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useShop } from '../context/ShopContext.jsx';
import ProductCard from '../components/ProductCard.jsx';
import Loader from '../components/Loader.jsx';

export default function ProductDetail() {
  const { id } = useParams();
  const { user } = useAuth();
  const { addToCart, toggleWishlist, wishlistIds } = useShop();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [img, setImg] = useState(0);
  const [qty, setQty] = useState(1);
  const [selected, setSelected] = useState({});
  const [error, setError] = useState('');

  useEffect(() => {
    setData(null); setImg(0); setQty(1); setSelected({});
    api.get(`/products/${id}`).then((r) => setData(r.data)).catch(() => setError('Product not found'));
  }, [id]);

  if (error) return <div className="container py-5"><div className="alert alert-danger">{error}</div></div>;
  if (!data) return <Loader />;
  const { product, seller, related } = data;
  const variantLabel = product.variants.map((v) => selected[v.name]).filter(Boolean).join(' / ');
  const discount = product.mrp > product.price ? Math.round(((product.mrp - product.price) / product.mrp) * 100) : 0;

  const guard = () => {
    if (!user) { navigate('/login'); return false; }
    if (user.role !== 'customer') return false;
    if (product.variants.some((v) => !selected[v.name])) { alert('Please choose all options'); return false; }
    return true;
  };

  return (
    <div className="container py-4">
      <div className="row g-4">
        <div className="col-md-5">
          <img className="product-img rounded border" src={product.images[img] || 'https://placehold.co/600x600?text=No+Image'} alt={product.name} />
          <div className="d-flex gap-2 mt-2">
            {product.images.map((src, i) => (
              <img key={i} src={src} width="64" height="64" className={`rounded border pointer ${i === img ? 'border-warning border-3' : ''}`} onClick={() => setImg(i)} alt="" />
            ))}
          </div>
        </div>
        <div className="col-md-7">
          <small className="text-muted">{product.category?.name} {product.brand && `· ${product.brand}`}</small>
          <h3>{product.name}</h3>
          <div className="fs-4 fw-bold">{money(product.price)}
            {discount > 0 && <small className="fs-6 ms-2 text-muted text-decoration-line-through">{money(product.mrp)}</small>}
            {discount > 0 && <span className="badge bg-success ms-2">{discount}% off</span>}
          </div>
          <p className="mt-3">{product.description}</p>
          {seller && <p className="text-muted small">Sold by <strong>{seller.shopName}</strong></p>}

          {product.variants.map((v) => (
            <div className="mb-3" key={v.name}>
              <div className="fw-semibold mb-1">{v.name}</div>
              <div className="d-flex gap-2 flex-wrap">
                {v.options.map((o) => (
                  <button key={o} className={`btn btn-sm ${selected[v.name] === o ? 'btn-dark' : 'btn-outline-dark'}`} onClick={() => setSelected({ ...selected, [v.name]: o })}>{o}</button>
                ))}
              </div>
            </div>
          ))}

          {product.stock === 0 ? <div className="alert alert-danger py-2">Out of stock</div> : (
            <>
              {product.stock <= product.reorderPoint && <div className="text-danger mb-2">Hurry! Only {product.stock} left in stock.</div>}
              <div className="d-flex align-items-center gap-3 mb-3">
                <input type="number" min="1" max={product.stock} value={qty} className="form-control" style={{ width: 90 }}
                  onChange={(e) => setQty(Math.max(1, Math.min(product.stock, Number(e.target.value) || 1)))} />
                <button className="btn btn-warning" onClick={() => guard() && addToCart(product._id, qty, variantLabel)}>Add to cart</button>
                <button className="btn btn-dark" onClick={async () => { if (guard() && (await addToCart(product._id, qty, variantLabel))) navigate('/cart'); }}>Buy now</button>
                {user?.role === 'customer' && (
                  <button className="btn btn-outline-danger" onClick={() => toggleWishlist(product._id)}>{wishlistIds.includes(product._id) ? '❤️ Wishlisted' : '🤍 Wishlist'}</button>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {related.length > 0 && (
        <>
          <h5 className="mt-5 mb-3">You may also like</h5>
          <div className="row g-3">{related.map((p) => <div className="col-6 col-md-3" key={p._id}><ProductCard product={{ ...p, category: product.category }} /></div>)}</div>
        </>
      )}
    </div>
  );
}
