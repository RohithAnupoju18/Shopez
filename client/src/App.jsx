import { Routes, Route, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import DashboardLayout from './components/DashboardLayout.jsx';
import { useAuth, homePathFor } from './context/AuthContext.jsx';

import Home from './pages/Home.jsx';
import Products from './pages/Products.jsx';
import ProductDetail from './pages/ProductDetail.jsx';
import Cart from './pages/Cart.jsx';
import Checkout from './pages/Checkout.jsx';
import Orders from './pages/Orders.jsx';
import OrderDetail from './pages/OrderDetail.jsx';
import Wishlist from './pages/Wishlist.jsx';
import Profile from './pages/Profile.jsx';
import Notifications from './pages/Notifications.jsx';
import CouponManager from './pages/CouponManager.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';

import SellerDashboard from './pages/seller/SellerDashboard.jsx';
import SellerProducts from './pages/seller/SellerProducts.jsx';
import SellerInventory from './pages/seller/SellerInventory.jsx';
import SellerOrders from './pages/seller/SellerOrders.jsx';
import SellerEarnings from './pages/seller/SellerEarnings.jsx';
import SellerProfile from './pages/seller/SellerProfile.jsx';

import AdminDashboard from './pages/admin/AdminDashboard.jsx';
import AdminUsers from './pages/admin/AdminUsers.jsx';
import AdminSellers from './pages/admin/AdminSellers.jsx';
import AdminCatalog from './pages/admin/AdminCatalog.jsx';
import AdminInventory from './pages/admin/AdminInventory.jsx';
import AdminOrders from './pages/admin/AdminOrders.jsx';
import AdminBanners from './pages/admin/AdminBanners.jsx';
import AdminFinance from './pages/admin/AdminFinance.jsx';
import AdminReports from './pages/admin/AdminReports.jsx';

import DeliveryDashboard from './pages/delivery/DeliveryDashboard.jsx';

// Staff roles don't use the storefront; send them to their own panel
function Storefront({ children }) {
  const { user } = useAuth();
  if (user && user.role !== 'customer') return <Navigate to={homePathFor(user.role)} replace />;
  return children;
}

function SellerPanelLayout() {
  const { user } = useAuth();
  return <DashboardLayout key={user?._id} role="seller" />;
}

export default function App() {
  const customer = (el) => <ProtectedRoute roles={['customer']}>{el}</ProtectedRoute>;
  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Storefront><Home /></Storefront>} />
        <Route path="/products" element={<Storefront><Products /></Storefront>} />
        <Route path="/products/:id" element={<ProductDetail />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route path="/cart" element={customer(<Cart />)} />
        <Route path="/checkout" element={customer(<Checkout />)} />
        <Route path="/orders" element={customer(<Orders />)} />
        <Route path="/orders/:id" element={customer(<OrderDetail />)} />
        <Route path="/wishlist" element={customer(<Wishlist />)} />
        <Route path="/profile" element={<ProtectedRoute><Profile /></ProtectedRoute>} />
        <Route path="/notifications" element={<ProtectedRoute><Notifications /></ProtectedRoute>} />

        <Route path="/seller" element={<ProtectedRoute roles={['seller']}><SellerPanelLayout /></ProtectedRoute>}>
          <Route index element={<SellerDashboard />} />
          <Route path="products" element={<SellerProducts />} />
          <Route path="coupons" element={<CouponManager role="seller" />} />
          <Route path="inventory" element={<SellerInventory />} />
          <Route path="orders" element={<SellerOrders />} />
          <Route path="earnings" element={<SellerEarnings />} />
          <Route path="profile" element={<SellerProfile />} />
        </Route>

        <Route path="/admin" element={<ProtectedRoute roles={['admin']}><DashboardLayout role="admin" /></ProtectedRoute>}>
          <Route index element={<AdminDashboard />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="sellers" element={<AdminSellers />} />
          <Route path="catalog" element={<AdminCatalog />} />
          <Route path="coupons" element={<CouponManager role="admin" />} />
          <Route path="inventory" element={<AdminInventory />} />
          <Route path="orders" element={<AdminOrders />} />
          <Route path="banners" element={<AdminBanners />} />
          <Route path="finance" element={<AdminFinance />} />
          <Route path="reports" element={<AdminReports />} />
        </Route>

        <Route path="/delivery" element={<ProtectedRoute roles={['delivery']}><DashboardLayout role="delivery" /></ProtectedRoute>}>
          <Route index element={<DeliveryDashboard />} />
          <Route path="history" element={<DeliveryDashboard history />} />
        </Route>

        <Route path="*" element={<div className="container py-5 text-center"><h3>404 — Page not found</h3></div>} />
      </Routes>
      <ToastContainer position="top-right" autoClose={2500} />
    </>
  );
}
