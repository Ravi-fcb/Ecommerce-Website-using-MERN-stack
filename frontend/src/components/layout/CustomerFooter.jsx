import { Link } from 'react-router-dom';
import { ShoppingBag, ShieldCheck } from 'lucide-react';

const CustomerFooter = () => {
  return (
    <footer className="bg-[#0B1120] text-slate-300 mt-16 border-t border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <Link to="/" className="inline-flex items-center gap-2 text-white font-bold text-lg">
              <ShoppingBag className="w-5 h-5 text-slate-200" />
              <span>NexCart Commerce</span>
            </Link>
            <p className="mt-3 text-sm text-slate-400 leading-relaxed">
              Production-grade e-commerce storefront powered by MongoDB, Express, React, Node.js,
              and Razorpay.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white mb-4">
              Shop
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <Link to="/products" className="hover:text-white transition">
                  All Products
                </Link>
              </li>
              <li>
                <Link to="/products?featured=true" className="hover:text-white transition">
                  Featured Picks
                </Link>
              </li>
              <li>
                <Link to="/products?sort=bestselling" className="hover:text-white transition">
                  Best Sellers
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white mb-4">
              Account
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-400">
              <li>
                <Link to="/orders" className="hover:text-white transition">
                  My Orders
                </Link>
              </li>
              <li>
                <Link to="/wishlist" className="hover:text-white transition">
                  Wishlist
                </Link>
              </li>
              <li>
                <Link to="/profile" className="hover:text-white transition">
                  Profile & Addresses
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-white mb-4">
              Administration
            </h3>
            <Link
              to="/admin"
              className="inline-flex items-center gap-2 text-sm text-slate-300 hover:text-white transition"
            >
              <ShieldCheck className="w-4 h-4 text-[#6366F1]" />
              Admin Portal
            </Link>
            <p className="mt-4 text-xs text-slate-500 leading-relaxed">
              Payments secured via Razorpay Test Mode & HMAC-SHA256 verification.
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default CustomerFooter;
