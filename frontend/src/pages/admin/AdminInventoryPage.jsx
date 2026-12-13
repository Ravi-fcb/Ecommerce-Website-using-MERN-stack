import { useEffect, useState } from 'react';
import { Boxes, AlertTriangle, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { formatINR, safeArray, getErrorMessage } from '../../utils/formatters';
import { PageSpinner } from '../../components/common/LoadingSkeleton';

const AdminInventoryPage = () => {
  const [products, setProducts] = useState([]);
  const [reports, setReports] = useState(null);
  const [stockDrafts, setStockDrafts] = useState({});
  const [loading, setLoading] = useState(true);

  const loadInventory = async () => {
    setLoading(true);
    try {
      const [prodRes, repRes] = await Promise.all([
        api.get('/products?includeInactive=true&limit=50'),
        api.get('/admin/reports'),
      ]);
      const list = safeArray(prodRes.data?.products);
      setProducts(list);
      setReports(repRes.data?.reports?.inventory || null);
      const drafts = {};
      list.forEach((p) => {
        drafts[p._id] = p.stock;
      });
      setStockDrafts(drafts);
    } catch {
      toast.error('Failed to load inventory.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadInventory();
  }, []);

  const handleSaveStock = async (productId) => {
    const qty = Number(stockDrafts[productId]);
    if (Number.isNaN(qty) || qty < 0) {
      toast.error('Enter a valid non-negative stock quantity.');
      return;
    }
    try {
      await api.put(`/products/${productId}`, { stock: qty });
      toast.success('Stock updated.');
      loadInventory();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) return <PageSpinner label="Loading inventory..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0F172A]">Inventory Control</h1>
        <p className="text-sm text-slate-500">Monitor stock thresholds and adjust SKU quantities</p>
      </div>

      {reports && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
            <div className="text-xs font-bold uppercase text-slate-400">Total SKUs</div>
            <div className="text-2xl font-extrabold text-[#0F172A] mt-1">{reports.totalSkus}</div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
            <div className="text-xs font-bold uppercase text-slate-400">Units in Stock</div>
            <div className="text-2xl font-extrabold text-[#0F172A] mt-1">
              {reports.totalUnitsInStock}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
            <div className="text-xs font-bold uppercase text-slate-400">Stock Valuation</div>
            <div className="text-2xl font-extrabold text-[#0F172A] mt-1">
              {formatINR(reports.totalInventoryValue)}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5">
            <div className="text-xs font-bold uppercase text-slate-400">Out of Stock</div>
            <div className="text-2xl font-extrabold text-rose-600 mt-1">
              {reports.outOfStockCount}
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase text-slate-500">
                <th className="py-3.5 px-4">Product</th>
                <th className="py-3.5 px-4">SKU</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Sold</th>
                <th className="py-3.5 px-4">Stock Level</th>
                <th className="py-3.5 px-4 text-right">Update</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {products.map((p) => {
                const isLow = p.stock <= (p.lowStockThreshold || 5);
                return (
                  <tr key={p._id}>
                    <td className="py-3.5 px-4 font-semibold text-[#0F172A]">{p.name}</td>
                    <td className="py-3.5 px-4 text-xs font-mono text-slate-500">{p.sku}</td>
                    <td className="py-3.5 px-4">
                      {p.stock === 0 ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-rose-700 bg-rose-50 px-2.5 py-1 rounded-full">
                          Out of Stock
                        </span>
                      ) : isLow ? (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 bg-amber-50 px-2.5 py-1 rounded-full">
                          <AlertTriangle className="w-3 h-3" /> Low Stock
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full">
                          <Boxes className="w-3 h-3" /> Healthy
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">{p.soldCount || 0}</td>
                    <td className="py-3.5 px-4">
                      <input
                        type="number"
                        min="0"
                        value={stockDrafts[p._id] ?? p.stock}
                        onChange={(e) =>
                          setStockDrafts({ ...stockDrafts, [p._id]: e.target.value })
                        }
                        className="w-24 border border-slate-200 rounded-xl px-3 py-1.5 text-sm font-semibold outline-none focus:border-[#4F46E5]"
                      />
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => handleSaveStock(p._id)}
                        className="inline-flex items-center gap-1 bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold px-3 py-1.5 rounded-xl"
                      >
                        <Check className="w-3.5 h-3.5" /> Save
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminInventoryPage;
