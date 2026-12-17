import { useEffect, useState } from 'react';
import api from '../api.js';
import ProductCard from '../components/ProductCard.jsx';
import Loader from '../components/Loader.jsx';
import { useShop } from '../context/ShopContext.jsx';

export default function Wishlist() {
  const [items, setItems] = useState(null);
  const { wishlistIds } = useShop();
  useEffect(() => { api.get('/wishlist').then((r) => setItems(r.data)); }, [wishlistIds]);
  if (!items) return <Loader />;
  return (
    <div className="container py-4">
      <h4 className="mb-3">My wishlist</h4>
      {items.length === 0 ? <div className="alert alert-light">Your wishlist is empty.</div> : (
        <div className="row g-3">{items.map((p) => <div className="col-6 col-md-3" key={p._id}><ProductCard product={p} /></div>)}</div>
      )}
    </div>
  );
}
