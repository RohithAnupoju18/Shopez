import { Link, useNavigate } from 'react-router-dom';
import { useShop } from '../context/ShopContext.jsx';
import { money } from '../api.js';

export default function Cart() {
  const { cart, updateCartItem, removeCartItem } = useShop();
  const navigate = useNavigate();
  const total = cart.items.reduce((s, i) => s + i.product.price * i.quantity, 0);

  if (cart.items.length === 0) {
    return <div className="container py-5 text-center"><h4>Your cart is empty</h4><Link to="/products" className="btn btn-warning mt-3">Start shopping</Link></div>;
  }

  return (
    <div className="container py-4">
      <h4 className="mb-3">Shopping cart</h4>
      <div className="row g-4">
        <div className="col-lg-8">
          {cart.items.map((i) => (
            <div className="card mb-2" key={i._id}><div className="card-body d-flex gap-3 align-items-center">
              <img src={i.product.images?.[0]} width="80" height="80" className="rounded" style={{ objectFit: 'cover' }} alt="" />
              <div className="flex-grow-1">
                <Link to={`/products/${i.product._id}`} className="fw-semibold text-dark text-decoration-none">{i.product.name}</Link>
                {i.variant && <div className="small text-muted">{i.variant}</div>}
                <div>{money(i.product.price)}</div>
              </div>
              <div className="input-group" style={{ width: 120 }}>
                <button className="btn btn-outline-secondary btn-sm" disabled={i.quantity <= 1} onClick={() => updateCartItem(i._id, i.quantity - 1)}>−</button>
                <span className="form-control form-control-sm text-center">{i.quantity}</span>
                <button className="btn btn-outline-secondary btn-sm" disabled={i.quantity >= i.product.stock} onClick={() => updateCartItem(i._id, i.quantity + 1)}>+</button>
              </div>
              <div className="fw-bold" style={{ width: 90 }}>{money(i.product.price * i.quantity)}</div>
              <button className="btn btn-sm btn-outline-danger" onClick={() => removeCartItem(i._id)}>✕</button>
            </div></div>
          ))}
        </div>
        <div className="col-lg-4">
          <div className="card"><div className="card-body">
            <h6>Order summary</h6>
            <div className="d-flex justify-content-between"><span>Subtotal</span><strong>{money(total)}</strong></div>
            <small className="text-muted">Shipping is calculated at checkout</small>
            <button className="btn btn-warning w-100 mt-3" onClick={() => navigate('/checkout')}>Proceed to checkout</button>
          </div></div>
        </div>
      </div>
    </div>
  );
}
