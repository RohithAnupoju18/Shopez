import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth, homePathFor } from '../context/AuthContext.jsx';
import { useShop } from '../context/ShopContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { cartCount, unread } = useShop();
  const [q, setQ] = useState('');
  const navigate = useNavigate();

  const submit = (e) => {
    e.preventDefault();
    navigate(`/products?search=${encodeURIComponent(q)}`);
  };

  return (
    <nav className="navbar navbar-expand-lg navbar-dark bg-dark sticky-top">
      <div className="container-fluid px-3">
        <Link className="navbar-brand brand" to={homePathFor(user?.role)}>Shop<span>EZ</span></Link>
        <button className="navbar-toggler" data-bs-toggle="collapse" data-bs-target="#nav"><span className="navbar-toggler-icon" /></button>
        <div className="collapse navbar-collapse" id="nav">
          {(!user || user.role === 'customer') && (
            <form className="d-flex mx-lg-3 flex-grow-1" style={{ maxWidth: 480 }} onSubmit={submit}>
              <input className="form-control me-2" placeholder="Search products..." value={q} onChange={(e) => setQ(e.target.value)} />
              <button className="btn btn-warning">Search</button>
            </form>
          )}
          <ul className="navbar-nav ms-auto align-items-lg-center gap-lg-2">
            {(!user || user.role === 'customer') && <li className="nav-item"><NavLink className="nav-link" to="/products">Products</NavLink></li>}
            {user?.role === 'customer' && (
              <>
                <li className="nav-item"><NavLink className="nav-link" to="/wishlist">Wishlist</NavLink></li>
                <li className="nav-item"><NavLink className="nav-link" to="/orders">Orders</NavLink></li>
                <li className="nav-item">
                  <NavLink className="nav-link" to="/cart">Cart {cartCount > 0 && <span className="badge bg-warning text-dark">{cartCount}</span>}</NavLink>
                </li>
              </>
            )}
            {user && (
              <li className="nav-item">
                <NavLink className="nav-link" to="/notifications">🔔 {unread > 0 && <span className="badge bg-danger">{unread}</span>}</NavLink>
              </li>
            )}
            {!user ? (
              <>
                <li className="nav-item"><NavLink className="nav-link" to="/login">Login</NavLink></li>
                <li className="nav-item"><NavLink className="btn btn-warning btn-sm" to="/register">Sign up</NavLink></li>
              </>
            ) : (
              <li className="nav-item dropdown">
                <a className="nav-link dropdown-toggle" href="#!" data-bs-toggle="dropdown">{user.name} <small className="text-capitalize text-warning">({user.role})</small></a>
                <ul className="dropdown-menu dropdown-menu-end">
                  {user.role !== 'admin' && <li><Link className="dropdown-item" to="/profile">My profile</Link></li>}
                  {user.role !== 'customer' && <li><Link className="dropdown-item" to={homePathFor(user.role)}>Dashboard</Link></li>}
                  <li><button className="dropdown-item" onClick={() => { logout(); navigate('/'); }}>Logout</button></li>
                </ul>
              </li>
            )}
          </ul>
        </div>
      </div>
    </nav>
  );
}
