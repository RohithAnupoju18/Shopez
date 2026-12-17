import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import api, { errMsg, money } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useShop } from '../context/ShopContext.jsx';
import AddressForm from '../components/AddressForm.jsx';

export default function Checkout() {
  const { user, setUser } = useAuth();
  const { cart, setCart } = useShop();
  const navigate = useNavigate();
  const [settings, setSettings] = useState({ shippingFee: 40, freeShippingThreshold: 500 });
  const [addressId, setAddressId] = useState('');
  const [adding, setAdding] = useState(false);
  const [payment, setPayment] = useState('cod');
  const [busy, setBusy] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponBusy, setCouponBusy] = useState(false);

  useEffect(() => {
    const def = user.addresses.find((a) => a.isDefault) || user.addresses[0];
    if (def && !addressId) setAddressId(def._id);
    setAdding(user.addresses.length === 0);
  }, [user.addresses]); // eslint-disable-line

  useEffect(() => { api.get('/settings/public').then((r) => setSettings(r.data)).catch(() => {}); }, []);

  const itemsTotal = cart.items.reduce((s, i) => s + i.product.price * i.quantity, 0);
  const shipping = itemsTotal >= settings.freeShippingThreshold ? 0 : settings.shippingFee;
  const couponDiscount = appliedCoupon?.discountAmount || 0;

  const applyCoupon = async () => {
    if (!couponCode.trim()) return toast.error('Enter a coupon code');
    setCouponBusy(true);
    try {
      const { data } = await api.post('/coupons/validate', { code: couponCode });
      setAppliedCoupon(data);
      setCouponCode(data.code);
      toast.success('Coupon applied');
    } catch (e) {
      setAppliedCoupon(null);
      toast.error(errMsg(e));
    } finally {
      setCouponBusy(false);
    }
  };

  if (cart.items.length === 0) return <div className="container py-5 text-center">Your cart is empty. <Link to="/products">Browse products</Link></div>;

  const saveAddress = async (addr) => {
    const { data } = await api.post('/auth/addresses', addr);
    setUser({ ...user, addresses: data });
    setAddressId(data[data.length - 1]._id);
    setAdding(false);
    toast.success('Address saved');
  };

  const placeOrder = async () => {
    if (!addressId) return toast.error('Select a delivery address');
    setBusy(true);
    try {
      const { data } = await api.post('/orders', { addressId, paymentMethod: payment, couponCode: appliedCoupon?.code });
      setCart({ items: [] });
      toast.success('Order placed successfully!');
      navigate(`/orders/${data._id}`);
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  return (
    <div className="container py-4">
      <h4 className="mb-3">Checkout</h4>
      <div className="row g-4">
        <div className="col-lg-8">
          <div className="card mb-3"><div className="card-body">
            <h6>Delivery address</h6>
            {user.addresses.map((a) => (
              <label key={a._id} className="d-block border rounded p-2 mb-2 pointer">
                <input type="radio" className="form-check-input me-2" checked={addressId === a._id} onChange={() => setAddressId(a._id)} />
                <strong>{a.label}</strong> — {a.name}, {a.line1}, {a.city}, {a.state} - {a.pincode} {a.phone && `· ${a.phone}`}
              </label>
            ))}
            {adding ? <AddressForm onSave={saveAddress} onCancel={user.addresses.length ? () => setAdding(false) : null} />
              : <button className="btn btn-outline-dark btn-sm" onClick={() => setAdding(true)}>+ Add new address</button>}
          </div></div>

          <div className="card"><div className="card-body">
            <h6>Payment method</h6>
            <label className="d-block mb-1"><input type="radio" className="form-check-input me-2" checked={payment === 'cod'} onChange={() => setPayment('cod')} />Cash on delivery</label>
            <label className="d-block"><input type="radio" className="form-check-input me-2" checked={payment === 'online'} onChange={() => setPayment('online')} />Online payment (demo / simulated)</label>
          </div></div>
        </div>

        <div className="col-lg-4">
          <div className="card"><div className="card-body">
            <h6>Order summary</h6>
            {cart.items.map((i) => (
              <div className="d-flex justify-content-between small" key={i._id}><span>{i.product.name} × {i.quantity}</span><span>{money(i.product.price * i.quantity)}</span></div>
            ))}
            <hr />
            <div className="d-flex justify-content-between"><span>Items</span><span>{money(itemsTotal)}</span></div>
            <div className="input-group input-group-sm mt-3">
              <input className="form-control text-uppercase" placeholder="Coupon code" value={couponCode} onChange={(e) => { setCouponCode(e.target.value); setAppliedCoupon(null); }} />
              <button type="button" className="btn btn-outline-dark" disabled={couponBusy} onClick={applyCoupon}>{couponBusy ? 'Checking…' : 'Apply'}</button>
            </div>
            {appliedCoupon && <div className="d-flex justify-content-between text-success small mt-2"><span>{appliedCoupon.code} applied</span><span>-{money(couponDiscount)}</span></div>}
            <div className="d-flex justify-content-between"><span>Shipping</span><span>{shipping ? money(shipping) : 'FREE'}</span></div>
            <div className="d-flex justify-content-between fw-bold fs-5 mt-2"><span>Total</span><span>{money(itemsTotal - couponDiscount + shipping)}</span></div>
            <button className="btn btn-warning w-100 mt-3" disabled={busy} onClick={placeOrder}>{busy ? 'Placing order...' : 'Place order'}</button>
          </div></div>
        </div>
      </div>
    </div>
  );
}
