import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  MapPin,
  Plus,
  CreditCard,
  Banknote,
  ShieldCheck,
  CheckCircle2,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { formatINR, resolveImageUrl, safeArray, getErrorMessage } from '../../utils/formatters';
import { PageSpinner } from '../../components/common/LoadingSkeleton';

const CheckoutPage = () => {
  const { cart, refreshCart, clearLocalCartState } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [showAddressForm, setShowAddressForm] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('razorpay');
  const [loading, setLoading] = useState(true);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [idempotencyKey] = useState(() => `idem_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`);

  // Simulated Razorpay modal state (used only in local dev when Razorpay API keys are not yet configured)
  const [simModal, setSimModal] = useState(null);

  const [newAddress, setNewAddress] = useState({
    label: 'Home',
    fullName: user?.name || '',
    phone: user?.phone || '',
    street: '',
    apartment: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
    isDefault: true,
  });

  useEffect(() => {
    const loadAddresses = async () => {
      try {
        const { data } = await api.get('/addresses');
        const list = safeArray(data?.addresses);
        setAddresses(list);
        const def = list.find((a) => a.isDefault) || list[0];
        if (def) {
          setSelectedAddressId(def._id);
        } else {
          setShowAddressForm(true);
        }
      } catch {
        setShowAddressForm(true);
      } finally {
        setLoading(false);
      }
    };
    loadAddresses();
  }, []);

  const handleSaveNewAddress = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/addresses', newAddress);
      const updated = [data.address, ...addresses];
      setAddresses(updated);
      setSelectedAddressId(data.address._id);
      setShowAddressForm(false);
      toast.success('Address added.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddressId) {
      toast.error('Please select or add a delivery address.');
      return;
    }

    setPlacingOrder(true);
    try {
      if (paymentMethod === 'cod') {
        const { data } = await api.post('/orders', {
          addressId: selectedAddressId,
          paymentMethod: 'cod',
          couponCode: cart.couponCode,
        });
        clearLocalCartState();
        await refreshCart();
        toast.success('Order placed successfully!');
        navigate(`/orders/${data.order._id}`);
        return;
      }

      // Razorpay Flow
      const { data } = await api.post('/payments/create-order', {
        addressId: selectedAddressId,
        couponCode: cart.couponCode,
        idempotencyKey,
      });

      if (data.testSimulation) {
        setSimModal({
          order: data.order,
          razorpayOrder: data.razorpayOrder,
        });
        setPlacingOrder(false);
        return;
      }

      if (!window.Razorpay) {
        toast.error('Razorpay checkout script failed to load. Refresh and try again.');
        setPlacingOrder(false);
        return;
      }

      const options = {
        key: data.keyId,
        amount: data.razorpayOrder.amount,
        currency: data.razorpayOrder.currency,
        name: 'NexCart Commerce',
        description: `Order ${data.order.orderNumber}`,
        order_id: data.razorpayOrder.id,
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
          contact: user?.phone || '',
        },
        theme: { color: '#4F46E5' },
        handler: async (response) => {
          try {
            const verifyRes = await api.post('/payments/verify', {
              orderId: data.order._id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            clearLocalCartState();
            await refreshCart();
            toast.success('Payment verified and order confirmed!');
            navigate(`/orders/${verifyRes.data.order._id}`);
          } catch (err) {
            toast.error(getErrorMessage(err, 'Payment verification failed.'));
          }
        },
        modal: {
          ondismiss: () => {
            setPlacingOrder(false);
            toast('Payment cancelled.');
          },
        },
      };

      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      toast.error(getErrorMessage(err));
      setPlacingOrder(false);
    }
  };

  const handleCompleteTestSimulation = async () => {
    if (!simModal) return;
    setPlacingOrder(true);
    try {
      const verifyRes = await api.post('/payments/verify', {
        orderId: simModal.order._id,
        razorpay_order_id: simModal.razorpayOrder.id,
        testSimulation: true,
      });
      setSimModal(null);
      clearLocalCartState();
      await refreshCart();
      toast.success('Test payment verified and order confirmed!');
      navigate(`/orders/${verifyRes.data.order._id}`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setPlacingOrder(false);
    }
  };

  if (loading) return <PageSpinner label="Preparing checkout..." />;

  const items = safeArray(cart?.items);
  if (items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <div className="bg-white rounded-2xl border border-slate-200 p-10">
          <h2 className="text-xl font-bold text-[#0F172A]">Nothing to checkout</h2>
          <p className="text-sm text-slate-500 mt-2">Add products to your cart before checking out.</p>
          <Link
            to="/products"
            className="mt-5 inline-block bg-[#4F46E5] text-white text-sm font-semibold px-6 py-2.5 rounded-xl"
          >
            Go to Catalog
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight mb-6">
        Checkout
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT: Address & Payment Method */}
        <div className="lg:col-span-8 space-y-6">
          {/* Shipping Address Card */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MapPin className="w-5 h-5 text-[#4F46E5]" />
                <h2 className="text-lg font-bold text-[#0F172A]">Delivery Address</h2>
              </div>
              <button
                type="button"
                onClick={() => setShowAddressForm((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4F46E5] hover:underline"
              >
                <Plus className="w-4 h-4" />
                {showAddressForm ? 'Cancel' : 'Add New Address'}
              </button>
            </div>

            {addresses.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {addresses.map((addr) => {
                  const selected = selectedAddressId === addr._id;
                  return (
                    <button
                      type="button"
                      key={addr._id}
                      onClick={() => setSelectedAddressId(addr._id)}
                      className={`text-left p-4 rounded-xl border transition ${
                        selected
                          ? 'border-[#4F46E5] bg-indigo-50/40 ring-2 ring-indigo-100'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-bold uppercase tracking-wider text-[#4F46E5]">
                          {addr.label}
                        </span>
                        {selected && <CheckCircle2 className="w-4 h-4 text-[#4F46E5]" />}
                      </div>
                      <p className="font-bold text-sm text-[#0F172A]">{addr.fullName}</p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {addr.street}
                        {addr.apartment ? `, ${addr.apartment}` : ''}
                      </p>
                      <p className="text-xs text-slate-600">
                        {addr.city}, {addr.state} - {addr.postalCode}
                      </p>
                      <p className="text-xs text-slate-500 mt-1">Phone: {addr.phone}</p>
                    </button>
                  );
                })}
              </div>
            )}

            {showAddressForm && (
              <form
                onSubmit={handleSaveNewAddress}
                className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3"
              >
                <input
                  required
                  placeholder="Recipient Full Name"
                  value={newAddress.fullName}
                  onChange={(e) => setNewAddress({ ...newAddress, fullName: e.target.value })}
                  className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-[#4F46E5]"
                />
                <input
                  required
                  placeholder="Phone Number"
                  value={newAddress.phone}
                  onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
                  className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-[#4F46E5]"
                />
                <input
                  required
                  placeholder="Street Address"
                  value={newAddress.street}
                  onChange={(e) => setNewAddress({ ...newAddress, street: e.target.value })}
                  className="sm:col-span-2 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-[#4F46E5]"
                />
                <input
                  placeholder="Apartment / Suite (Optional)"
                  value={newAddress.apartment}
                  onChange={(e) => setNewAddress({ ...newAddress, apartment: e.target.value })}
                  className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-[#4F46E5]"
                />
                <input
                  required
                  placeholder="City"
                  value={newAddress.city}
                  onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                  className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-[#4F46E5]"
                />
                <input
                  required
                  placeholder="State"
                  value={newAddress.state}
                  onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })}
                  className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-[#4F46E5]"
                />
                <input
                  required
                  placeholder="PIN / Postal Code"
                  value={newAddress.postalCode}
                  onChange={(e) => setNewAddress({ ...newAddress, postalCode: e.target.value })}
                  className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-[#4F46E5]"
                />
                <div className="sm:col-span-2 flex justify-end">
                  <button
                    type="submit"
                    className="bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold px-5 py-2.5 rounded-xl"
                  >
                    Save & Select Address
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Payment Method Card */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-4">
            <h2 className="text-lg font-bold text-[#0F172A]">Payment Method</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPaymentMethod('razorpay')}
                className={`p-4 rounded-xl border text-left flex items-start gap-3 transition ${
                  paymentMethod === 'razorpay'
                    ? 'border-[#4F46E5] bg-indigo-50/40 ring-2 ring-indigo-100'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <CreditCard className="w-5 h-5 text-[#4F46E5] mt-0.5 shrink-0" />
                <div>
                  <div className="font-bold text-sm text-[#0F172A]">
                    Razorpay (Cards, UPI, NetBanking)
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Test Mode • Backend HMAC-SHA256 verified
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('cod')}
                className={`p-4 rounded-xl border text-left flex items-start gap-3 transition ${
                  paymentMethod === 'cod'
                    ? 'border-[#4F46E5] bg-indigo-50/40 ring-2 ring-indigo-100'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <Banknote className="w-5 h-5 text-emerald-600 mt-0.5 shrink-0" />
                <div>
                  <div className="font-bold text-sm text-[#0F172A]">Cash on Delivery</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Pay via cash or UPI when delivered
                  </div>
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT: Summary */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-5">
          <h2 className="text-lg font-bold text-[#0F172A]">Order Summary</h2>

          <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
            {items.map((item) => (
              <div key={item._id} className="flex items-center justify-between gap-3 text-sm">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={resolveImageUrl(item.product?.images?.[0]?.url)}
                    alt={item.product?.name}
                    className="w-11 h-11 rounded-lg object-cover bg-slate-100 shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="font-semibold text-[#0F172A] truncate">{item.product?.name}</p>
                    <p className="text-xs text-slate-500">Qty: {item.quantity}</p>
                  </div>
                </div>
                <span className="font-semibold text-[#0F172A] shrink-0">
                  {formatINR(item.itemTotal)}
                </span>
              </div>
            ))}
          </div>

          <hr className="border-slate-100" />

          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="font-semibold text-[#0F172A]">{formatINR(cart.subtotal)}</span>
            </div>
            {cart.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-600">
                <span>Coupon ({cart.couponCode})</span>
                <span className="font-semibold">-{formatINR(cart.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <span>Tax (GST 18%)</span>
              <span className="font-semibold text-[#0F172A]">{formatINR(cart.taxAmount)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Shipping</span>
              <span className="font-semibold text-emerald-600">
                {cart.shippingCost === 0 ? 'FREE' : formatINR(cart.shippingCost)}
              </span>
            </div>
          </div>

          <hr className="border-slate-100" />

          <div className="flex justify-between items-center text-base font-bold text-[#0F172A]">
            <span>Total Payable</span>
            <span className="text-xl">{formatINR(cart.totalAmount)}</span>
          </div>

          <button
            type="button"
            disabled={placingOrder}
            onClick={handlePlaceOrder}
            className="w-full bg-[#4F46E5] hover:bg-[#4338CA] disabled:opacity-60 text-white font-semibold text-sm py-3.5 rounded-xl shadow-sm transition"
          >
            {placingOrder
              ? 'Processing...'
              : paymentMethod === 'razorpay'
              ? `Pay ${formatINR(cart.totalAmount)} with Razorpay`
              : `Place COD Order (${formatINR(cart.totalAmount)})`}
          </button>

          <p className="text-[11px] text-slate-400 flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            256-bit encrypted & backend-verified totals
          </p>
        </div>
      </div>

      {/* Test Mode Razorpay Simulation Modal when RAZORPAY_KEY_ID is not yet set */}
      {simModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-xl overflow-hidden border border-slate-200">
            <div className="bg-[#4F46E5] text-white p-5 flex items-center justify-between">
              <div>
                <div className="text-xs uppercase tracking-wider opacity-80">
                  Razorpay Test Mode
                </div>
                <div className="text-lg font-bold">NexCart Commerce</div>
              </div>
              <button onClick={() => setSimModal(null)} className="text-white/80 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="bg-[#F8FAFC] rounded-xl p-4 flex justify-between items-center">
                <span className="text-sm text-slate-600">Amount Payable</span>
                <span className="text-xl font-extrabold text-[#0F172A]">
                  {formatINR(simModal.order.totalAmount)}
                </span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                Local development test-mode checkout is active because live{' '}
                <code>RAZORPAY_KEY_ID</code> credentials are not configured in{' '}
                <code>backend/.env</code>. Click below to simulate a verified test payment.
              </p>
              <button
                type="button"
                disabled={placingOrder}
                onClick={handleCompleteTestSimulation}
                className="w-full bg-[#4F46E5] hover:bg-[#4338CA] text-white font-semibold text-sm py-3 rounded-xl transition"
              >
                {placingOrder ? 'Verifying...' : 'Authorize Test Payment'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CheckoutPage;
