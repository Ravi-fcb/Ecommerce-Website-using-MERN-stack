import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, ArrowRight, ShoppingBag } from 'lucide-react';
import api from '../../services/api';
import { formatINR, formatDate, resolveImageUrl, safeArray } from '../../utils/formatters';
import { PageSpinner } from '../../components/common/LoadingSkeleton';

const statusBadgeStyles = {
  Confirmed: 'bg-indigo-50 text-[#4F46E5]',
  Processing: 'bg-amber-50 text-amber-700',
  Shipped: 'bg-sky-50 text-sky-700',
  Delivered: 'bg-emerald-50 text-emerald-700',
  Cancelled: 'bg-rose-50 text-rose-700',
};

const MyOrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/orders/my-orders')
      .then(({ data }) => setOrders(safeArray(data?.orders)))
      .catch(() => setOrders([]))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSpinner label="Loading your orders..." />;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight mb-6">
        My Orders
      </h1>

      {orders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-12 text-center">
          <div className="w-14 h-14 rounded-2xl bg-indigo-50 text-[#4F46E5] flex items-center justify-center mx-auto mb-4">
            <Package className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-[#0F172A]">No orders placed yet</h2>
          <p className="text-sm text-slate-500 mt-1.5">
            Once you complete a purchase, your order timeline and tracking will appear here.
          </p>
          <Link
            to="/products"
            className="mt-6 inline-flex items-center gap-2 bg-[#4F46E5] text-white font-semibold text-sm px-6 py-3 rounded-xl"
          >
            <ShoppingBag className="w-4 h-4" />
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <div
              key={order._id}
              className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-bold text-base text-[#0F172A]">{order.orderNumber}</span>
                  <span
                    className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                      statusBadgeStyles[order.orderStatus] || 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {order.orderStatus}
                  </span>
                </div>
                <p className="text-xs text-slate-500">Placed {formatDate(order.createdAt)}</p>
                <div className="flex items-center gap-2 pt-1">
                  {safeArray(order.items).slice(0, 4).map((item, idx) => (
                    <img
                      key={idx}
                      src={resolveImageUrl(item.image)}
                      alt={item.name}
                      className="w-10 h-10 rounded-lg object-cover border border-slate-200 bg-slate-50"
                    />
                  ))}
                  {order.items?.length > 4 && (
                    <span className="text-xs font-medium text-slate-500">
                      +{order.items.length - 4} more
                    </span>
                  )}
                </div>
              </div>

              <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3">
                <div className="text-right">
                  <div className="text-xs text-slate-400">Total Amount</div>
                  <div className="text-lg font-bold text-[#0F172A]">
                    {formatINR(order.totalAmount)}
                  </div>
                </div>
                <Link
                  to={`/orders/${order._id}`}
                  className="inline-flex items-center gap-1.5 bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold px-4 py-2.5 rounded-xl transition"
                >
                  View Details
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyOrdersPage;
