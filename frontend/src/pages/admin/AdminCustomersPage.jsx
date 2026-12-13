import { useEffect, useState, useCallback } from 'react';
import { Search, Eye, X, ShieldCheck, ShieldOff } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { formatINR, formatShortDate, safeArray, getErrorMessage } from '../../utils/formatters';
import { PageSpinner } from '../../components/common/LoadingSkeleton';

const AdminCustomersPage = () => {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [details, setDetails] = useState(null);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/admin/customers', {
        params: { ...(search && { search }), limit: 40 },
      });
      setCustomers(safeArray(data?.customers));
    } catch {
      toast.error('Failed to load customers.');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const handleToggleStatus = async (customer) => {
    try {
      const { data } = await api.put(`/admin/customers/${customer._id}/status`, {
        isActive: !customer.isActive,
      });
      toast.success(data.message);
      loadCustomers();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const viewCustomerOrders = async (id) => {
    try {
      const { data } = await api.get(`/admin/customers/${id}`);
      setDetails(data);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0F172A]">Customers</h1>
        <p className="text-sm text-slate-500">View customer lifetime value, orders, and account access</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, or phone..."
            className="w-full border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-sm outline-none focus:border-[#4F46E5]"
          />
        </div>
      </div>

      {loading ? (
        <PageSpinner label="Loading customers..." />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase text-slate-500">
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Phone</th>
                  <th className="py-3.5 px-4">Joined</th>
                  <th className="py-3.5 px-4">Orders</th>
                  <th className="py-3.5 px-4">Total Spent</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customers.map((c) => (
                  <tr key={c._id} className="hover:bg-slate-50/50">
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-[#0F172A]">{c.name}</div>
                      <div className="text-xs text-slate-400">{c.email}</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">{c.phone || '—'}</td>
                    <td className="py-3.5 px-4 text-xs text-slate-500">
                      {formatShortDate(c.createdAt)}
                    </td>
                    <td className="py-3.5 px-4 font-semibold">{c.orderCount || 0}</td>
                    <td className="py-3.5 px-4 font-bold text-[#0F172A]">
                      {formatINR(c.totalSpent || 0)}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                          c.isActive
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {c.isActive ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-1">
                      <button
                        onClick={() => viewCustomerOrders(c._id)}
                        className="p-2 rounded-lg text-slate-500 hover:bg-indigo-50 hover:text-[#4F46E5]"
                        title="View order history"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleToggleStatus(c)}
                        className={`p-2 rounded-lg transition ${
                          c.isActive
                            ? 'text-slate-500 hover:bg-rose-50 hover:text-rose-600'
                            : 'text-emerald-600 hover:bg-emerald-50'
                        }`}
                        title={c.isActive ? 'Disable account' : 'Enable account'}
                      >
                        {c.isActive ? <ShieldOff className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {details && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="font-bold text-lg text-[#0F172A]">{details.customer?.name}</h2>
                <p className="text-xs text-slate-500">{details.customer?.email}</p>
              </div>
              <button onClick={() => setDetails(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <h3 className="text-sm font-bold text-[#0F172A]">
              Order History ({safeArray(details.orders).length})
            </h3>
            {safeArray(details.orders).length === 0 ? (
              <p className="text-sm text-slate-500">This customer has not placed any orders yet.</p>
            ) : (
              <div className="divide-y divide-slate-100 border border-slate-100 rounded-xl">
                {details.orders.map((o) => (
                  <div key={o._id} className="p-3 flex items-center justify-between text-sm">
                    <div>
                      <div className="font-semibold text-[#0F172A]">{o.orderNumber}</div>
                      <div className="text-xs text-slate-500">
                        {formatShortDate(o.createdAt)} • {o.orderStatus}
                      </div>
                    </div>
                    <span className="font-bold">{formatINR(o.totalAmount)}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminCustomersPage;
