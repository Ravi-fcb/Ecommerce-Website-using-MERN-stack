import { useEffect, useState, useCallback } from 'react';
import { Search, Eye, X, RefreshCcw } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { formatINR, formatDate, resolveImageUrl, safeArray, getErrorMessage } from '../../utils/formatters';
import { PageSpinner } from '../../components/common/LoadingSkeleton';

const STATUS_OPTIONS = ['Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];

const AdminOrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [orderPayment, setOrderPayment] = useState(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/orders/admin/all', {
        params: {
          ...(search && { search }),
          ...(statusFilter !== 'all' && { status: statusFilter }),
          limit: 40,
        },
      });
      setOrders(safeArray(data?.orders));
    } catch {
      toast.error('Failed to load orders.');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleStatusChange = async (orderId, newStatus) => {
    try {
      const { data } = await api.put(`/orders/${orderId}/status`, { status: newStatus });
      toast.success(data.message);
      loadOrders();
      if (selectedOrder?._id === orderId) {
        setSelectedOrder(data.order);
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const openDetails = async (orderId) => {
    try {
      const { data } = await api.get(`/orders/${orderId}`);
      setSelectedOrder(data.order);
      setOrderPayment(data.payment);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleRefund = async (orderId) => {
    if (!window.confirm('Process full refund and cancel this order?')) return;
    try {
      const { data } = await api.post('/payments/refund', {
        orderId,
        reason: 'Refund processed by administrator',
      });
      toast.success(data.message);
      setSelectedOrder(data.order);
      loadOrders();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0F172A]">Order Management</h1>
        <p className="text-sm text-slate-500">Track fulfillment, update order statuses, and manage refunds</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Order ID or customer..."
            className="w-full border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-sm outline-none focus:border-[#4F46E5]"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-slate-200 rounded-xl px-3.5 py-2 text-sm outline-none"
        >
          <option value="all">All Statuses</option>
          {STATUS_OPTIONS.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <PageSpinner label="Loading orders..." />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase text-slate-500">
                  <th className="py-3.5 px-4">Order ID</th>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4">Payment</th>
                  <th className="py-3.5 px-4">Total</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((order) => (
                  <tr key={order._id} className="hover:bg-slate-50/50">
                    <td className="py-3.5 px-4 font-bold text-[#0F172A]">{order.orderNumber}</td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[#0F172A]">
                        {order.user?.name || order.shippingAddress?.fullName}
                      </div>
                      <div className="text-xs text-slate-400">{order.user?.email}</div>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500">{formatDate(order.createdAt)}</td>
                    <td className="py-3.5 px-4">
                      <span className="uppercase text-xs font-semibold text-slate-600">
                        {order.paymentMethod}
                      </span>{' '}
                      <span
                        className={`text-xs font-semibold px-2 py-0.5 rounded-full ml-1 ${
                          order.paymentStatus === 'paid'
                            ? 'bg-emerald-50 text-emerald-700'
                            : order.paymentStatus === 'refunded'
                            ? 'bg-rose-50 text-rose-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {order.paymentStatus}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-bold text-[#0F172A]">
                      {formatINR(order.totalAmount)}
                    </td>
                    <td className="py-3.5 px-4">
                      <select
                        value={order.orderStatus}
                        onChange={(e) => handleStatusChange(order._id, e.target.value)}
                        className="border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold outline-none focus:border-[#4F46E5]"
                      >
                        {STATUS_OPTIONS.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => openDetails(order._id)}
                        className="p-2 rounded-lg text-slate-500 hover:bg-indigo-50 hover:text-[#4F46E5]"
                        aria-label="View order details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="font-bold text-lg text-[#0F172A]">{selectedOrder.orderNumber}</h2>
                <p className="text-xs text-slate-500">{formatDate(selectedOrder.createdAt)}</p>
              </div>
              <button onClick={() => setSelectedOrder(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="bg-[#F8FAFC] p-4 rounded-xl">
                <div className="font-bold text-[#0F172A] mb-1">Shipping Address</div>
                <p>{selectedOrder.shippingAddress?.fullName}</p>
                <p className="text-xs text-slate-600">
                  {selectedOrder.shippingAddress?.street}, {selectedOrder.shippingAddress?.city},{' '}
                  {selectedOrder.shippingAddress?.state} - {selectedOrder.shippingAddress?.postalCode}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Phone: {selectedOrder.shippingAddress?.phone}
                </p>
              </div>
              <div className="bg-[#F8FAFC] p-4 rounded-xl space-y-1">
                <div className="font-bold text-[#0F172A] mb-1">Payment Info</div>
                <p className="text-xs">
                  Gateway: <span className="uppercase font-semibold">{selectedOrder.paymentMethod}</span>
                </p>
                <p className="text-xs">
                  Status: <span className="capitalize font-semibold">{selectedOrder.paymentStatus}</span>
                </p>
                {orderPayment?.razorpayPaymentId && (
                  <p className="text-xs font-mono text-slate-600">
                    Pay ID: {orderPayment.razorpayPaymentId}
                  </p>
                )}
                {orderPayment?.refundId && (
                  <p className="text-xs font-mono text-rose-600">Refund ID: {orderPayment.refundId}</p>
                )}
              </div>
            </div>

            <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl">
              {safeArray(selectedOrder.items).map((item, idx) => (
                <div key={idx} className="p-3 flex items-center justify-between gap-3 text-sm">
                  <div className="flex items-center gap-3">
                    <img
                      src={resolveImageUrl(item.image)}
                      alt={item.name}
                      className="w-10 h-10 rounded-lg object-cover bg-slate-100"
                    />
                    <div>
                      <p className="font-semibold text-[#0F172A]">{item.name}</p>
                      <p className="text-xs text-slate-500">
                        Qty {item.quantity} × {formatINR(item.price)}
                      </p>
                    </div>
                  </div>
                  <span className="font-bold">{formatINR(item.itemTotal)}</span>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between pt-2 border-t border-slate-100">
              <div className="text-sm font-bold text-[#0F172A]">
                Total: {formatINR(selectedOrder.totalAmount)}
              </div>
              {selectedOrder.paymentStatus === 'paid' && (
                <button
                  onClick={() => handleRefund(selectedOrder._id)}
                  className="inline-flex items-center gap-1.5 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold px-4 py-2 rounded-xl"
                >
                  <RefreshCcw className="w-3.5 h-3.5" />
                  Issue Full Refund
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminOrdersPage;
