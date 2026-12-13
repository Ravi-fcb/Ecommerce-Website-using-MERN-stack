import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, Check, Clock, Truck, Package, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { formatINR, formatDate, resolveImageUrl, safeArray, getErrorMessage } from '../../utils/formatters';
import { PageSpinner } from '../../components/common/LoadingSkeleton';

const STEPS = [
  { key: 'Confirmed', label: 'Confirmed', icon: Check },
  { key: 'Processing', label: 'Processing', icon: Clock },
  { key: 'Shipped', label: 'Shipped', icon: Truck },
  { key: 'Delivered', label: 'Delivered', icon: Package },
];

const OrderDetailsPage = () => {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);

  const loadOrder = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/orders/${id}`);
      setOrder(data.order);
    } catch {
      setOrder(null);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadOrder();
  }, [loadOrder]);

  const handleCancelOrder = async () => {
    if (!window.confirm('Are you sure you want to cancel this order?')) return;
    setCancelling(true);
    try {
      const { data } = await api.put(`/orders/${id}/cancel`, {
        reason: 'Cancelled by customer',
      });
      setOrder(data.order);
      toast.success('Order cancelled.');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setCancelling(false);
    }
  };

  if (loading) return <PageSpinner label="Loading order details..." />;

  if (!order) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center">
        <div className="bg-white rounded-2xl border border-slate-200 p-10">
          <h2 className="text-xl font-bold text-[#0F172A]">Order Not Found</h2>
          <Link
            to="/orders"
            className="mt-5 inline-flex items-center gap-2 bg-[#4F46E5] text-white text-sm font-semibold px-5 py-2.5 rounded-xl"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to My Orders
          </Link>
        </div>
      </div>
    );
  }

  const currentIdx = STEPS.findIndex((s) => s.key === order.orderStatus);
  const isCancelled = order.orderStatus === 'Cancelled';
  const canCancel = ['Confirmed', 'Processing'].includes(order.orderStatus);
  const addr = order.shippingAddress || {};

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <Link
        to="/orders"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-[#0F172A] transition"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to My Orders
      </Link>

      {/* Primary Order Summary Card matching my-orders.png */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 sm:p-8 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-100">
          <div>
            <h1 className="text-2xl font-extrabold text-[#0F172A] tracking-tight">
              {order.orderNumber}
            </h1>
            <p className="text-sm text-slate-500 mt-1">Placed {formatDate(order.createdAt)}</p>
          </div>
          <div className="sm:text-right">
            <div className="text-xs font-medium text-slate-400">Current Status</div>
            <div
              className={`text-lg font-bold ${
                isCancelled
                  ? 'text-rose-600'
                  : order.orderStatus === 'Delivered'
                  ? 'text-emerald-600'
                  : 'text-[#4F46E5]'
              }`}
            >
              {order.orderStatus}
            </div>
          </div>
        </div>

        {/* 4-Step Progress Timeline */}
        {isCancelled ? (
          <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 flex items-center gap-3 text-rose-800 text-sm">
            <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
            <div>
              <span className="font-bold">Order Cancelled</span>
              {order.cancellationReason ? ` — ${order.cancellationReason}` : ''}
              {order.refundStatus !== 'none' && (
                <span className="ml-2 text-xs font-semibold uppercase bg-white px-2 py-0.5 rounded-full border border-rose-200">
                  Refund: {order.refundStatus}
                </span>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-2 py-2">
            {STEPS.map((step, idx) => {
              const Icon = step.icon;
              const completed = idx <= currentIdx;
              return (
                <div key={step.key} className="flex flex-col items-center text-center gap-2">
                  <div
                    className={`w-10 h-10 rounded-full flex items-center justify-center transition ${
                      completed
                        ? 'bg-emerald-500 text-white shadow-sm'
                        : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <span
                    className={`text-xs font-semibold ${
                      completed ? 'text-[#0F172A]' : 'text-slate-400'
                    }`}
                  >
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}

        {/* Delivery Address & Payment Breakdown */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-[#F8FAFC] rounded-xl p-5 border border-slate-100">
            <h2 className="text-sm font-bold text-[#0F172A] mb-3">Delivery Address</h2>
            <p className="font-semibold text-sm text-[#0F172A]">{addr.fullName}</p>
            <p className="text-sm text-slate-600 mt-0.5">
              {addr.street}
              {addr.apartment ? `, ${addr.apartment}` : ''}
            </p>
            <p className="text-sm text-slate-600">
              {addr.city}, {addr.state} - {addr.postalCode}
            </p>
            <p className="text-xs text-slate-500 mt-2">Phone: {addr.phone}</p>
          </div>

          <div className="bg-[#F8FAFC] rounded-xl p-5 border border-slate-100">
            <h2 className="text-sm font-bold text-[#0F172A] mb-3">Payment Breakdown</h2>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span>{formatINR(order.subtotal)}</span>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Discount ({order.couponCode})</span>
                  <span>-{formatINR(order.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Tax</span>
                <span>{formatINR(order.taxAmount)}</span>
              </div>
              {order.shippingCost > 0 && (
                <div className="flex justify-between text-slate-600">
                  <span>Shipping</span>
                  <span>{formatINR(order.shippingCost)}</span>
                </div>
              )}
              <div className="pt-2 border-t border-slate-200 flex justify-between font-bold text-[#0F172A]">
                <span>Total</span>
                <span>{formatINR(order.totalAmount)}</span>
              </div>
              <div className="text-xs text-slate-500 pt-1">
                Method: <span className="uppercase font-semibold">{order.paymentMethod}</span> •{' '}
                Payment: <span className="capitalize font-semibold">{order.paymentStatus}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Purchased Items */}
        <div>
          <h2 className="text-sm font-bold text-[#0F172A] mb-3">Items in this Order</h2>
          <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl overflow-hidden">
            {safeArray(order.items).map((item, i) => (
              <div key={i} className="p-4 flex items-center justify-between gap-4 bg-white">
                <div className="flex items-center gap-3.5 min-w-0">
                  <img
                    src={resolveImageUrl(item.image)}
                    alt={item.name}
                    className="w-14 h-14 rounded-xl object-cover bg-slate-100 shrink-0"
                  />
                  <div className="min-w-0">
                    <Link
                      to={`/products/${item.product}`}
                      className="font-semibold text-sm text-[#0F172A] hover:text-[#4F46E5] truncate block"
                    >
                      {item.name}
                    </Link>
                    <p className="text-xs text-slate-500">
                      SKU: {item.sku} • Qty: {item.quantity} × {formatINR(item.price)}
                    </p>
                  </div>
                </div>
                <span className="font-bold text-sm text-[#0F172A] shrink-0">
                  {formatINR(item.itemTotal)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {canCancel && (
          <div className="flex justify-end pt-2">
            <button
              type="button"
              disabled={cancelling}
              onClick={handleCancelOrder}
              className="border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-semibold px-4 py-2.5 rounded-xl transition"
            >
              {cancelling ? 'Cancelling...' : 'Cancel Order'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default OrderDetailsPage;
