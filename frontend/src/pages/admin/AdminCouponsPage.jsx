import { useEffect, useState } from 'react';
import { Plus, Edit2, Trash2, X, Ticket } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { formatINR, formatShortDate, safeArray, getErrorMessage } from '../../utils/formatters';
import { PageSpinner } from '../../components/common/LoadingSkeleton';

const emptyCoupon = {
  code: '',
  description: '',
  discountType: 'percentage',
  discountValue: '',
  minOrderAmount: '0',
  maxDiscountAmount: '',
  expiryDate: '',
  usageLimit: '',
  isActive: true,
};

const AdminCouponsPage = () => {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyCoupon);
  const [saving, setSaving] = useState(false);

  const loadCoupons = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/coupons');
      setCoupons(safeArray(data?.coupons));
    } catch {
      toast.error('Failed to load coupons.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCoupons();
  }, []);

  const openCreate = () => {
    setEditing(null);
    const nextMonth = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    setForm({ ...emptyCoupon, expiryDate: nextMonth });
    setModalOpen(true);
  };

  const openEdit = (c) => {
    setEditing(c);
    setForm({
      code: c.code,
      description: c.description || '',
      discountType: c.discountType,
      discountValue: String(c.discountValue),
      minOrderAmount: String(c.minOrderAmount || 0),
      maxDiscountAmount: c.maxDiscountAmount ? String(c.maxDiscountAmount) : '',
      expiryDate: c.expiryDate ? new Date(c.expiryDate).toISOString().split('T')[0] : '',
      usageLimit: c.usageLimit ? String(c.usageLimit) : '',
      isActive: Boolean(c.isActive),
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        discountValue: Number(form.discountValue),
        minOrderAmount: Number(form.minOrderAmount || 0),
        maxDiscountAmount: form.maxDiscountAmount ? Number(form.maxDiscountAmount) : null,
        usageLimit: form.usageLimit ? Number(form.usageLimit) : null,
      };
      if (editing) {
        await api.put(`/coupons/${editing._id}`, payload);
        toast.success('Coupon updated.');
      } else {
        await api.post('/coupons', payload);
        toast.success('Coupon created.');
      }
      setModalOpen(false);
      loadCoupons();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id, code) => {
    if (!window.confirm(`Delete coupon ${code}?`)) return;
    try {
      await api.delete(`/coupons/${id}`);
      toast.success('Coupon deleted.');
      loadCoupons();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F172A]">Coupons & Promotions</h1>
          <p className="text-sm text-slate-500">Configure percentage and fixed discount codes</p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-semibold px-4 py-2.5 rounded-xl"
        >
          <Plus className="w-4 h-4" />
          Create Coupon
        </button>
      </div>

      {loading ? (
        <PageSpinner label="Loading coupons..." />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase text-slate-500">
                  <th className="py-3.5 px-4">Code</th>
                  <th className="py-3.5 px-4">Discount</th>
                  <th className="py-3.5 px-4">Min Order</th>
                  <th className="py-3.5 px-4">Usage</th>
                  <th className="py-3.5 px-4">Expires</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {coupons.map((c) => (
                  <tr key={c._id}>
                    <td className="py-3.5 px-4">
                      <div className="inline-flex items-center gap-2 font-bold text-[#4F46E5]">
                        <Ticket className="w-4 h-4" />
                        {c.code}
                      </div>
                      <div className="text-xs text-slate-500">{c.description}</div>
                    </td>
                    <td className="py-3.5 px-4 font-semibold">
                      {c.discountType === 'percentage'
                        ? `${c.discountValue}%`
                        : formatINR(c.discountValue)}
                    </td>
                    <td className="py-3.5 px-4">{formatINR(c.minOrderAmount)}</td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {c.usedCount || 0} / {c.usageLimit ?? '∞'}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-slate-500">
                      {formatShortDate(c.expiryDate)}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                          c.isActive ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {c.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-1">
                      <button
                        onClick={() => openEdit(c)}
                        className="p-2 rounded-lg text-slate-500 hover:bg-indigo-50 hover:text-[#4F46E5]"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(c._id, c.code)}
                        className="p-2 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-bold text-lg text-[#0F172A]">
                {editing ? 'Edit Coupon' : 'Create Coupon'}
              </h2>
              <button onClick={() => setModalOpen(false)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-3">
              <input
                required
                placeholder="Coupon Code (e.g. SAVE20)"
                value={form.code}
                onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm uppercase outline-none focus:border-[#4F46E5]"
              />
              <input
                placeholder="Description"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none focus:border-[#4F46E5]"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={form.discountType}
                  onChange={(e) => setForm({ ...form, discountType: e.target.value })}
                  className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none"
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed (₹)</option>
                </select>
                <input
                  required
                  type="number"
                  min="1"
                  placeholder="Discount Value"
                  value={form.discountValue}
                  onChange={(e) => setForm({ ...form, discountValue: e.target.value })}
                  className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  min="0"
                  placeholder="Min Order (₹)"
                  value={form.minOrderAmount}
                  onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })}
                  className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none"
                />
                <input
                  type="number"
                  min="0"
                  placeholder="Max Cap (optional)"
                  value={form.maxDiscountAmount}
                  onChange={(e) => setForm({ ...form, maxDiscountAmount: e.target.value })}
                  className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  required
                  type="date"
                  value={form.expiryDate}
                  onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
                  className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none"
                />
                <input
                  type="number"
                  min="1"
                  placeholder="Usage Limit"
                  value={form.usageLimit}
                  onChange={(e) => setForm({ ...form, usageLimit: e.target.value })}
                  className="border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm outline-none"
                />
              </div>
              <label className="flex items-center gap-2 text-sm text-slate-700">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                />
                Coupon Active
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-[#4F46E5] text-white text-xs font-semibold"
                >
                  {saving ? 'Saving...' : 'Save Coupon'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminCouponsPage;
