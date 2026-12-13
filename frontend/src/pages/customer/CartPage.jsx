import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Minus, Plus, Trash2, ArrowRight, ShoppingBag, Tag, AlertCircle } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { formatINR, resolveImageUrl, safeArray } from '../../utils/formatters';
import { PageSpinner } from '../../components/common/LoadingSkeleton';

const CartPage = () => {
  const { cart, cartLoading, updateQuantity, removeFromCart, applyCoupon } = useCart();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [couponInput, setCouponInput] = useState('');
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const items = safeArray(cart?.items);
  const notices = safeArray(cart?.notices);

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setApplyingCoupon(true);
    const ok = await applyCoupon(couponInput.trim());
    if (ok) setCouponInput('');
    setApplyingCoupon(false);
  };

  const handleProceed = () => {
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: '/checkout' } } });
      return;
    }
    navigate('/checkout');
  };

  if (cartLoading) return <PageSpinner label="Loading your cart..." />;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight mb-6">
        Shopping Cart ({cart.itemCount || 0} {cart.itemCount === 1 ? 'item' : 'items'})
      </h1>

      {notices.length > 0 && (
        <div className="mb-6 bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-1">
          {notices.map((msg, idx) => (
            <div key={idx} className="flex items-center gap-2 text-sm text-amber-900">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>{msg}</span>
            </div>
          ))}
        </div>
      )}

      {items.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-12 text-center">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-[#4F46E5] flex items-center justify-center mx-auto mb-4">
            <ShoppingBag className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-[#0F172A]">Your cart is empty</h2>
          <p className="text-sm text-slate-500 mt-1.5 max-w-md mx-auto">
            Looks like you haven’t added anything yet. Explore our latest electronics, audio, and
            workspace gear.
          </p>
          <Link
            to="/products"
            className="mt-6 inline-flex items-center gap-2 bg-[#4F46E5] hover:bg-[#4338CA] text-white font-semibold text-sm px-6 py-3 rounded-xl transition"
          >
            Browse Products
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT: Cart Items */}
          <div className="lg:col-span-8 space-y-4">
            {items.map((item) => {
              const prod = item.product || {};
              return (
                <div
                  key={item._id}
                  className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4">
                    <Link
                      to={`/products/${prod._id}`}
                      className="w-20 h-20 rounded-xl overflow-hidden bg-slate-100 shrink-0 border border-slate-100"
                    >
                      <img
                        src={resolveImageUrl(prod.images?.[0]?.url)}
                        alt={prod.name}
                        className="w-full h-full object-cover"
                      />
                    </Link>
                    <div className="min-w-0">
                      <Link
                        to={`/products/${prod._id}`}
                        className="font-bold text-[#0F172A] hover:text-[#4F46E5] transition line-clamp-1"
                      >
                        {prod.name}
                      </Link>
                      <p className="text-xs text-slate-500 mt-1">
                        Unit Price: {formatINR(item.price)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-5">
                    <div className="inline-flex items-center border border-slate-200 rounded-xl bg-[#F8FAFC] px-1.5 py-1">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item._id, item.quantity - 1)}
                        className="p-1.5 text-slate-600 hover:text-[#0F172A]"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center text-sm font-semibold">{item.quantity}</span>
                      <button
                        type="button"
                        disabled={item.quantity >= (prod.stock || 99)}
                        onClick={() => updateQuantity(item._id, item.quantity + 1)}
                        className="p-1.5 text-slate-600 hover:text-[#0F172A] disabled:opacity-30"
                        aria-label="Increase quantity"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-right min-w-[85px] font-bold text-[#0F172A]">
                      {formatINR(item.itemTotal)}
                    </div>

                    <button
                      type="button"
                      onClick={() => removeFromCart(item._id)}
                      aria-label="Remove item"
                      className="p-2 text-slate-400 hover:text-rose-600 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* RIGHT: Order Summary */}
          <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-5">
            <h2 className="text-lg font-bold text-[#0F172A]">Order Summary</h2>

            <form onSubmit={handleApplyCoupon} className="flex gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="COUPON (E.G. WELCOME10)"
                className="flex-1 min-w-0 border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-medium uppercase tracking-wide outline-none focus:border-[#4F46E5]"
              />
              <button
                type="submit"
                disabled={applyingCoupon}
                className="bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition shrink-0"
              >
                {applyingCoupon ? '...' : 'Apply'}
              </button>
            </form>

            {cart.couponCode && (
              <div className="flex items-center justify-between bg-indigo-50 text-[#4F46E5] px-3 py-2 rounded-xl text-xs font-semibold">
                <span className="inline-flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5" />
                  Applied: {cart.couponCode}
                </span>
                <button
                  type="button"
                  onClick={() => applyCoupon('')}
                  className="text-rose-600 hover:underline"
                >
                  Remove
                </button>
              </div>
            )}

            <hr className="border-slate-100" />

            <div className="space-y-3 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="font-semibold text-[#0F172A]">{formatINR(cart.subtotal)}</span>
              </div>
              {cart.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Discount</span>
                  <span className="font-semibold">-{formatINR(cart.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Tax (GST 18%)</span>
                <span className="font-semibold text-[#0F172A]">{formatINR(cart.taxAmount)}</span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Shipping</span>
                {cart.shippingCost === 0 ? (
                  <span className="font-bold text-emerald-600">FREE</span>
                ) : (
                  <span className="font-semibold text-[#0F172A]">{formatINR(cart.shippingCost)}</span>
                )}
              </div>
            </div>

            <hr className="border-slate-100" />

            <div className="flex justify-between items-center text-base font-bold text-[#0F172A]">
              <span>Total Payable</span>
              <span className="text-lg">{formatINR(cart.totalAmount)}</span>
            </div>

            <button
              type="button"
              onClick={handleProceed}
              className="w-full bg-[#4F46E5] hover:bg-[#4338CA] text-white font-semibold text-sm py-3.5 rounded-xl flex items-center justify-center gap-2 shadow-sm transition"
            >
              Proceed to Checkout
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default CartPage;
