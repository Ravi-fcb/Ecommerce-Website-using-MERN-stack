import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import {
  ShoppingBag,
  Search,
  Package,
  Heart,
  ShoppingCart,
  LogOut,
  ShieldCheck,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';

const CustomerNavbar = () => {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { cart } = useCart();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchTerm, setSearchTerm] = useState('');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/products?search=${encodeURIComponent(q)}` : '/products');
    setMobileMenuOpen(false);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const isActive = (path) => location.pathname === path;

  return (
    <header className="bg-white border-b border-slate-200/80 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Left: Logo */}
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-[#4F46E5] text-white flex items-center justify-center shadow-sm">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <span className="text-xl font-extrabold tracking-tight text-[#0F172A]">
            Nex<span className="text-[#4F46E5]">Cart</span>
          </span>
        </Link>

        {/* Center: Search Bar */}
        <form onSubmit={handleSearch} className="hidden md:flex flex-1 max-w-xl mx-4">
          <div className="relative w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search products, brands, SKUs..."
              className="w-full bg-[#F1F5F9] hover:bg-slate-200/60 focus:bg-white border border-transparent focus:border-[#4F46E5]/40 rounded-xl pl-10 pr-4 py-2 text-sm text-[#0F172A] placeholder-slate-400 outline-none transition"
            />
          </div>
        </form>

        {/* Right: Navigation */}
        <div className="hidden md:flex items-center gap-5 shrink-0">
          <Link
            to="/products"
            className={`text-sm font-medium transition ${
              isActive('/products') ? 'text-[#4F46E5] font-semibold' : 'text-slate-600 hover:text-[#0F172A]'
            }`}
          >
            Shop
          </Link>

          {isAuthenticated ? (
            <>
              <Link
                to="/orders"
                className={`inline-flex items-center gap-1.5 text-sm font-medium transition ${
                  isActive('/orders') ? 'text-[#4F46E5] font-semibold' : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                <Package className="w-4 h-4" />
                Orders
              </Link>

              <Link
                to="/wishlist"
                aria-label="Wishlist"
                className={`p-1.5 rounded-lg transition ${
                  isActive('/wishlist') ? 'text-rose-600 bg-rose-50' : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                <Heart className="w-5 h-5" />
              </Link>

              <Link
                to="/cart"
                aria-label="Shopping Cart"
                className="relative p-1.5 text-slate-700 hover:text-[#4F46E5] transition"
              >
                <ShoppingCart className="w-5 h-5" />
                {cart.itemCount > 0 && (
                  <span className="absolute -top-1 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#4F46E5] text-white text-[10px] font-bold flex items-center justify-center">
                    {cart.itemCount}
                  </span>
                )}
              </Link>

              <div className="h-5 w-px bg-slate-200" />

              {isAdmin && (
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1 text-xs font-semibold bg-indigo-50 text-[#4F46E5] px-2.5 py-1.5 rounded-lg hover:bg-indigo-100 transition"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Admin
                </Link>
              )}

              <Link
                to="/profile"
                className="flex items-center gap-2 text-sm font-medium text-[#0F172A] hover:text-[#4F46E5] transition"
              >
                <span className="w-8 h-8 rounded-full bg-indigo-100 text-[#4F46E5] font-semibold text-xs flex items-center justify-center">
                  {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                </span>
                <span className="max-w-[120px] truncate">{user?.name}</span>
              </Link>

              <button
                onClick={handleLogout}
                title="Sign out"
                aria-label="Sign out"
                className="p-1.5 text-slate-400 hover:text-rose-600 transition"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </>
          ) : (
            <>
              <Link
                to="/cart"
                aria-label="Shopping Cart"
                className="relative p-1.5 text-slate-700 hover:text-[#4F46E5] transition"
              >
                <ShoppingCart className="w-5 h-5" />
                {cart.itemCount > 0 && (
                  <span className="absolute -top-1 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#4F46E5] text-white text-[10px] font-bold flex items-center justify-center">
                    {cart.itemCount}
                  </span>
                )}
              </Link>
              <Link
                to="/login"
                className="text-sm font-medium text-slate-700 hover:text-[#0F172A] transition"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-semibold px-4 py-2 rounded-xl shadow-sm transition"
              >
                Register
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Trigger */}
        <div className="flex md:hidden items-center gap-3">
          <Link to="/cart" className="relative p-1.5 text-slate-700">
            <ShoppingCart className="w-5 h-5" />
            {cart.itemCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] rounded-full bg-[#4F46E5] text-white text-[10px] font-bold flex items-center justify-center">
                {cart.itemCount}
              </span>
            )}
          </Link>
          <button
            onClick={() => setMobileMenuOpen((v) => !v)}
            className="p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            aria-label="Toggle Menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3">
          <form onSubmit={handleSearch} className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search products, brands, SKUs..."
              className="w-full bg-[#F1F5F9] rounded-xl pl-9 pr-4 py-2 text-sm outline-none"
            />
          </form>
          <div className="flex flex-col gap-2 pt-1">
            <Link to="/products" onClick={() => setMobileMenuOpen(false)} className="py-1.5 text-sm font-medium">
              Shop Catalog
            </Link>
            {isAuthenticated ? (
              <>
                <Link to="/orders" onClick={() => setMobileMenuOpen(false)} className="py-1.5 text-sm font-medium">
                  My Orders
                </Link>
                <Link to="/wishlist" onClick={() => setMobileMenuOpen(false)} className="py-1.5 text-sm font-medium">
                  Wishlist
                </Link>
                <Link to="/profile" onClick={() => setMobileMenuOpen(false)} className="py-1.5 text-sm font-medium">
                  Profile & Addresses
                </Link>
                {isAdmin && (
                  <Link to="/admin" onClick={() => setMobileMenuOpen(false)} className="py-1.5 text-sm font-semibold text-[#4F46E5]">
                    Admin Dashboard
                  </Link>
                )}
                <button
                  onClick={handleLogout}
                  className="text-left py-1.5 text-sm font-medium text-rose-600"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <div className="flex gap-3 pt-2">
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 text-center py-2 rounded-xl border border-slate-200 text-sm font-semibold"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex-1 text-center py-2 rounded-xl bg-[#4F46E5] text-white text-sm font-semibold"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};

export default CustomerNavbar;
