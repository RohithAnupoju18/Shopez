import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useShop } from '../context/ShopContext.jsx';
import { money } from '../api.js';

export default function ProductCard({ product }) {
  const { user } = useAuth();
  const { addToCart, wishlistIds, toggleWishlist } = useShop();
  const navigate = useNavigate();
  const inWishlist = wishlistIds.includes(product._id);
  const discount = product.mrp > product.price ? Math.round(((product.mrp - product.price) / product.mrp) * 100) : 0;

  const requireCustomer = (fn) => () => {
    if (!user) return navigate('/login');
    if (user.role !== 'customer') return;
    fn();
  };

  return (
    <div className="card product-card position-relative">
      {user?.role === 'customer' && (
        <button className="btn btn-light btn-sm wish-btn rounded-circle" onClick={requireCustomer(() => toggleWishlist(product._id))} title="Wishlist">
          {inWishlist ? '❤️' : '🤍'}
        </button>
      )}
      <Link to={`/products/${product._id}`}>
        <img className="product-img card-img-top" src={product.images?.[0] || 'https://placehold.co/600x600?text=No+Image'} alt={product.name} />
      </Link>
      <div className="card-body d-flex flex-column">
        <small className="text-muted">{product.category?.name}</small>
        <Link to={`/products/${product._id}`} className="text-decoration-none text-dark fw-semibold">{product.name}</Link>
        <div className="my-1">
          <span className="fw-bold">{money(product.price)}</span>{' '}
          {discount > 0 && <><small className="text-muted text-decoration-line-through">{money(product.mrp)}</small> <small className="text-success">{discount}% off</small></>}
        </div>
        {product.stock === 0 ? <span className="badge bg-danger align-self-start">Out of stock</span>
          : product.stock <= product.reorderPoint ? <small className="text-danger">Only {product.stock} left!</small> : null}
        <button className="btn btn-warning btn-sm mt-auto" disabled={product.stock === 0}
          onClick={requireCustomer(() => (product.variants?.length ? navigate(`/products/${product._id}`) : addToCart(product._id, 1, '')))}>
          {product.variants?.length ? 'Choose options' : 'Add to cart'}
        </button>
      </div>
    </div>
  );
}
