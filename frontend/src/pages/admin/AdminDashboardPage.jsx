import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  TrendingUp,
  IndianRupee,
  ShoppingCart,
  Users,
  Package,
  AlertTriangle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import api from '../../services/api';
import { formatINR, formatShortDate, resolveImageUrl, safeArray } from '../../utils/formatters';
import { PageSpinner } from '../../components/common/LoadingSkeleton';

const AdminDashboardPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/admin/dashboard')
      .then((res) => setData(res.data?.dashboard || null))
      .catch(() => setError('Failed to load dashboard analytics.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <PageSpinner label="Loading executive metrics..." />;

  if (error || !data) {
    return (
      <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center">
        <p className="text-rose-600 font-semibold">{error || 'Dashboard unavailable.'}</p>
      </div>
    );
  }

  const summary = data.summary || {};
  const monthlyRevenue = safeArray(data.monthlyRevenue);
  const revenueByCategory = safeArray(data.revenueByCategory);
  const topSelling = safeArray(data.topSellingProducts);
  const lowStock = safeArray(data.lowStockProducts);
  const recentOrders = safeArray(data.recentOrders);

  return (
    <div className="space-y-6">
      {/* Page Title & 30-Day Pill */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] tracking-tight">
            Executive Dashboard
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Real-time revenue, order throughput, and inventory health
          </p>
        </div>

        <div className="inline-flex items-center gap-2 bg-white border border-slate-200/80 shadow-sm rounded-full px-4 py-2 text-xs font-semibold text-[#0F172A] self-start sm:self-auto">
          <TrendingUp className="w-4 h-4 text-emerald-500" />
          <span>
            30-Day Gross: {formatINR(summary.thirtyDayGross)} • Tax: {formatINR(summary.thirtyDayTax)}
          </span>
        </div>
      </div>

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 flex items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Total Revenue
            </div>
            <div className="text-2xl font-extrabold text-[#0F172A] mt-1.5">
              {formatINR(summary.totalRevenue)}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              Avg order {formatINR(summary.avgOrderValue)}
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <IndianRupee className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 flex items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Total Orders
            </div>
            <div className="text-2xl font-extrabold text-[#0F172A] mt-1.5">
              {summary.totalOrders || 0}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              {summary.awaitingFulfillment || 0} awaiting fulfillment
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-[#4F46E5] flex items-center justify-center shrink-0">
            <ShoppingCart className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 flex items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Total Customers
            </div>
            <div className="text-2xl font-extrabold text-[#0F172A] mt-1.5">
              {summary.totalCustomers || 0}
            </div>
            <div className="text-xs text-slate-500 mt-1">Registered accounts</div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 flex items-start justify-between gap-3">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Active Products
            </div>
            <div className="text-2xl font-extrabold text-[#0F172A] mt-1.5">
              {summary.activeProducts || 0}
            </div>
            <div className="text-xs text-slate-500 mt-1">
              {summary.lowStockCount || 0} low-stock alerts
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Package className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6">
          <h2 className="text-base font-bold text-[#0F172A] mb-5">Monthly Sales Revenue (INR)</h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyRevenue} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="revGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366F1" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#6366F1" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(value) => [formatINR(value), 'Revenue']}
                  contentStyle={{ borderRadius: '12px', borderColor: '#E2E8F0', fontSize: '12px' }}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke="#4F46E5"
                  strokeWidth={2.5}
                  fill="url(#revGradient)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6">
          <h2 className="text-base font-bold text-[#0F172A] mb-5">Revenue by Category</h2>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenueByCategory} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                <XAxis
                  dataKey="category"
                  tick={{ fontSize: 11, fill: '#64748B' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(value) => [formatINR(value), 'Revenue']}
                  contentStyle={{ borderRadius: '12px', borderColor: '#E2E8F0', fontSize: '12px' }}
                />
                <Bar dataKey="revenue" fill="#5B5FEF" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Row: Top-Selling & Low-Stock Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top-Selling Products */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6">
          <h2 className="text-base font-bold text-[#0F172A] mb-4">Top-Selling Products</h2>
          {topSelling.length === 0 ? (
            <p className="text-sm text-slate-500">No sales recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {topSelling.map((prod) => (
                <div key={prod._id} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={resolveImageUrl(prod.images?.[0]?.url)}
                      alt={prod.name}
                      className="w-10 h-10 rounded-xl object-cover bg-slate-100 shrink-0"
                    />
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-[#0F172A] truncate">{prod.name}</p>
                      <p className="text-xs text-slate-500">
                        {prod.category?.name || prod.brand} • {prod.soldCount} sold
                      </p>
                    </div>
                  </div>
                  <span className="font-bold text-sm text-[#0F172A] shrink-0">
                    {formatINR(prod.price)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Low-Stock Alerts */}
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              <h2 className="text-base font-bold text-[#0F172A]">Low-Stock Alerts</h2>
            </div>
            <Link
              to="/admin/inventory"
              className="text-xs font-semibold text-[#4F46E5] hover:underline"
            >
              Manage Stock
            </Link>
          </div>
          {lowStock.length === 0 ? (
            <p className="text-sm text-emerald-600 font-medium">All products are well-stocked.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {lowStock.map((prod) => (
                <div key={prod._id} className="py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-[#0F172A] truncate">{prod.name}</p>
                    <p className="text-xs text-slate-500">SKU: {prod.sku}</p>
                  </div>
                  <span
                    className={`text-xs font-bold px-2.5 py-1 rounded-full shrink-0 ${
                      prod.stock === 0
                        ? 'bg-rose-50 text-rose-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {prod.stock} left
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Orders */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-bold text-[#0F172A]">Recent Orders</h2>
          <Link to="/admin/orders" className="text-xs font-semibold text-[#4F46E5] hover:underline">
            View all orders →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-slate-100 text-xs uppercase text-slate-400">
                <th className="py-3 pr-4">Order ID</th>
                <th className="py-3 pr-4">Customer</th>
                <th className="py-3 pr-4">Status</th>
                <th className="py-3 pr-4">Payment</th>
                <th className="py-3 pr-4">Date</th>
                <th className="py-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentOrders.map((o) => (
                <tr key={o._id} className="hover:bg-slate-50/70">
                  <td className="py-3 pr-4 font-semibold text-[#0F172A]">{o.orderNumber}</td>
                  <td className="py-3 pr-4 text-slate-600">{o.user?.name || o.shippingAddress?.fullName}</td>
                  <td className="py-3 pr-4">
                    <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-50 text-[#4F46E5]">
                      {o.orderStatus}
                    </span>
                  </td>
                  <td className="py-3 pr-4 capitalize text-slate-600">{o.paymentStatus}</td>
                  <td className="py-3 pr-4 text-slate-500">{formatShortDate(o.createdAt)}</td>
                  <td className="py-3 text-right font-bold text-[#0F172A]">
                    {formatINR(o.totalAmount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboardPage;
