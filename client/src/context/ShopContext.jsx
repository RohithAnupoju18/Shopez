import { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { toast } from 'react-toastify';
import api, { errMsg } from '../api.js';
import { useAuth } from './AuthContext.jsx';

const ShopContext = createContext(null);
export const useShop = () => useContext(ShopContext);

// Cart, wishlist and notification counters for the logged-in customer
export function ShopProvider({ children }) {
  const { user } = useAuth();
  const [cart, setCart] = useState({ items: [] });
  const [wishlistIds, setWishlistIds] = useState([]);
  const [unread, setUnread] = useState(0);
  const userIdRef = useRef(user?._id);
  userIdRef.current = user?._id;

  const loadUnread = useCallback(async () => {
    const userId = userIdRef.current;
    if (!userId) return;
    try {
      const { data } = await api.get('/notifications');
      if (userIdRef.current === userId) setUnread(data.unread);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    let active = true;
    setCart({ items: [] });
    setWishlistIds([]);
    setUnread(0);
    if (!user) return () => { active = false; };

    api.get('/notifications').then((r) => { if (active) setUnread(r.data.unread); }).catch(() => {});
    if (user.role === 'customer') {
      api.get('/cart').then((r) => { if (active) setCart(r.data); }).catch(() => {});
      api.get('/wishlist/ids').then((r) => { if (active) setWishlistIds(r.data); }).catch(() => {});
    }
    return () => { active = false; };
  }, [user]);

  const addToCart = async (productId, quantity = 1, variant = '') => {
    const userId = userIdRef.current;
    try {
      const { data } = await api.post('/cart', { productId, quantity, variant });
      if (userIdRef.current === userId) setCart(data);
      toast.success('Added to cart');
      return true;
    } catch (e) { toast.error(errMsg(e)); return false; }
  };

  const updateCartItem = async (itemId, quantity) => {
    const userId = userIdRef.current;
    try {
      const { data } = await api.put(`/cart/${itemId}`, { quantity });
      if (userIdRef.current === userId) setCart(data);
    }
    catch (e) { toast.error(errMsg(e)); }
  };

  const removeCartItem = async (itemId) => {
    const userId = userIdRef.current;
    const { data } = await api.delete(`/cart/${itemId}`);
    if (userIdRef.current === userId) setCart(data);
  };

  const toggleWishlist = async (productId) => {
    const userId = userIdRef.current;
    try {
      const { data } = await api.post(`/wishlist/${productId}`);
      if (userIdRef.current === userId) setWishlistIds(data.ids);
      toast.info(data.added ? 'Added to wishlist' : 'Removed from wishlist');
    } catch (e) { toast.error(errMsg(e)); }
  };

  const cartCount = cart.items.reduce((s, i) => s + i.quantity, 0);

  return (
    <ShopContext.Provider value={{ cart, setCart, cartCount, addToCart, updateCartItem, removeCartItem, wishlistIds, toggleWishlist, unread, loadUnread }}>
      {children}
    </ShopContext.Provider>
  );
}
