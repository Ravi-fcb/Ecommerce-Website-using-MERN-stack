import { useEffect, useState, useCallback } from 'react';
import { Plus, Search, Edit2, Trash2, X, Upload, Star } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { formatINR, resolveImageUrl, safeArray, getErrorMessage } from '../../utils/formatters';
import { PageSpinner } from '../../components/common/LoadingSkeleton';

const emptyForm = {
  name: '',
  sku: '',
  brand: '',
  category: '',
  description: '',
  price: '',
  originalPrice: '',
  stock: '',
  lowStockThreshold: '5',
  isFeatured: false,
  isActive: true,
  imageUrlsText: '',
  specsText: '',
};

const AdminProductsPage = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');
  const [loading, setLoading] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [existingImages, setExistingImages] = useState([]);
  const [files, setFiles] = useState([]);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [prodRes, catRes] = await Promise.all([
        api.get('/products', {
          params: {
            includeInactive: 'true',
            limit: 50,
            ...(search && { search }),
            ...(catFilter !== 'all' && { category: catFilter }),
          },
        }),
        api.get('/categories?includeInactive=true'),
      ]);
      setProducts(safeArray(prodRes.data?.products));
      setCategories(safeArray(catRes.data?.categories));
    } catch {
      toast.error('Failed to load products.');
    } finally {
      setLoading(false);
    }
  }, [search, catFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...emptyForm, category: categories[0]?._id || '' });
    setExistingImages([]);
    setFiles([]);
    setModalOpen(true);
  };

  const openEdit = (p) => {
    setEditing(p);
    setForm({
      name: p.name || '',
      sku: p.sku || '',
      brand: p.brand || '',
      category: p.category?._id || p.category || '',
      description: p.description || '',
      price: String(p.price ?? ''),
      originalPrice: String(p.originalPrice ?? ''),
      stock: String(p.stock ?? ''),
      lowStockThreshold: String(p.lowStockThreshold ?? 5),
      isFeatured: Boolean(p.isFeatured),
      isActive: Boolean(p.isActive),
      imageUrlsText: '',
      specsText: safeArray(p.specifications)
        .map((s) => `${s.key}: ${s.value}`)
        .join('\n'),
    });
    setExistingImages(safeArray(p.images));
    setFiles([]);
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append('name', form.name);
      fd.append('sku', form.sku);
      fd.append('brand', form.brand);
      fd.append('category', form.category);
      fd.append('description', form.description);
      fd.append('price', form.price);
      fd.append('originalPrice', form.originalPrice || form.price);
      fd.append('stock', form.stock);
      fd.append('lowStockThreshold', form.lowStockThreshold || '5');
      fd.append('isFeatured', String(form.isFeatured));
      fd.append('isActive', String(form.isActive));

      const specs = form.specsText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const [key, ...rest] = line.split(':');
          return { key: key?.trim(), value: rest.join(':').trim() };
        })
        .filter((s) => s.key && s.value);
      fd.append('specifications', JSON.stringify(specs));

      const extraUrls = form.imageUrlsText
        .split('\n')
        .map((u) => u.trim())
        .filter(Boolean);
      if (extraUrls.length > 0) {
        fd.append('imageUrls', JSON.stringify(extraUrls));
      }

      if (editing) {
        fd.append('keepImages', JSON.stringify(existingImages));
      }

      for (const f of files) {
        fd.append('images', f);
      }

      if (editing) {
        await api.put(`/products/${editing._id}`, fd);
        toast.success('Product updated.');
      } else {
        await api.post('/products', fd);
        toast.success('Product created.');
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Delete "${name}" permanently?`)) return;
    try {
      await api.delete(`/products/${id}`);
      toast.success('Product deleted.');
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const toggleFeatured = async (p) => {
    try {
      await api.put(`/products/${p._id}`, { isFeatured: !p.isFeatured });
      toast.success(`Updated featured flag for ${p.name}`);
      loadData();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold text-[#0F172A]">Products</h1>
          <p className="text-sm text-slate-500">Manage catalog items, pricing, discounts, and images</p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-semibold px-4 py-2.5 rounded-xl shadow-sm transition self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Add Product
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, brand, or SKU..."
            className="w-full border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-sm outline-none focus:border-[#4F46E5]"
          />
        </div>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="border border-slate-200 rounded-xl px-3.5 py-2 text-sm outline-none"
        >
          <option value="all">All Categories</option>
          {categories.map((c) => (
            <option key={c._id} value={c._id}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      {loading ? (
        <PageSpinner label="Loading products..." />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/70 text-xs uppercase text-slate-500">
                  <th className="py-3.5 px-4">Product</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Price</th>
                  <th className="py-3.5 px-4">Stock</th>
                  <th className="py-3.5 px-4">Featured</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((p) => (
                  <tr key={p._id} className="hover:bg-slate-50/50">
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <img
                          src={resolveImageUrl(p.images?.[0]?.url)}
                          alt={p.name}
                          className="w-11 h-11 rounded-xl object-cover bg-slate-100 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-semibold text-[#0F172A] truncate max-w-[240px]">
                            {p.name}
                          </div>
                          <div className="text-xs text-slate-400">
                            {p.brand} • {p.sku}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">{p.category?.name || '—'}</td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-[#0F172A]">{formatINR(p.price)}</div>
                      {p.discountPercentage > 0 && (
                        <div className="text-xs text-rose-600 font-semibold">-{p.discountPercentage}%</div>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                          p.stock <= (p.lowStockThreshold || 5)
                            ? 'bg-amber-50 text-amber-700'
                            : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {p.stock} units
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        onClick={() => toggleFeatured(p)}
                        className={`p-1.5 rounded-lg transition ${
                          p.isFeatured ? 'text-amber-500 bg-amber-50' : 'text-slate-300 hover:text-slate-500'
                        }`}
                        title="Toggle featured"
                      >
                        <Star className={`w-4 h-4 ${p.isFeatured ? 'fill-amber-400' : ''}`} />
                      </button>
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-1">
                      <button
                        onClick={() => openEdit(p)}
                        className="p-2 rounded-lg text-slate-500 hover:bg-indigo-50 hover:text-[#4F46E5]"
                        aria-label="Edit product"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(p._id, p.name)}
                        className="p-2 rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600"
                        aria-label="Delete product"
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

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h2 className="text-lg font-bold text-[#0F172A]">
                {editing ? 'Edit Product' : 'Add New Product'}
              </h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-slate-600 uppercase">Product Name</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="mt-1 w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm outline-none focus:border-[#4F46E5]"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 uppercase">SKU</label>
                <input
                  required
                  value={form.sku}
                  onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })}
                  className="mt-1 w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm outline-none focus:border-[#4F46E5]"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 uppercase">Brand</label>
                <input
                  required
                  value={form.brand}
                  onChange={(e) => setForm({ ...form, brand: e.target.value })}
                  className="mt-1 w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm outline-none focus:border-[#4F46E5]"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 uppercase">Category</label>
                <select
                  required
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="mt-1 w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm outline-none focus:border-[#4F46E5]"
                >
                  {categories.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 uppercase">Stock Quantity</label>
                <input
                  required
                  type="number"
                  min="0"
                  value={form.stock}
                  onChange={(e) => setForm({ ...form, stock: e.target.value })}
                  className="mt-1 w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm outline-none focus:border-[#4F46E5]"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 uppercase">Selling Price (INR)</label>
                <input
                  required
                  type="number"
                  min="0"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  className="mt-1 w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm outline-none focus:border-[#4F46E5]"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 uppercase">Original Price / MRP</label>
                <input
                  type="number"
                  min="0"
                  value={form.originalPrice}
                  onChange={(e) => setForm({ ...form, originalPrice: e.target.value })}
                  className="mt-1 w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm outline-none focus:border-[#4F46E5]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-slate-600 uppercase">Description</label>
                <textarea
                  required
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="mt-1 w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm outline-none focus:border-[#4F46E5]"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="text-xs font-semibold text-slate-600 uppercase">
                  Specifications (Key: Value per line)
                </label>
                <textarea
                  rows={2}
                  value={form.specsText}
                  onChange={(e) => setForm({ ...form, specsText: e.target.value })}
                  placeholder="Battery Life: 24 Hours&#10;Warranty: 1 Year"
                  className="mt-1 w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm outline-none focus:border-[#4F46E5]"
                />
              </div>

              {existingImages.length > 0 && (
                <div className="sm:col-span-2">
                  <label className="text-xs font-semibold text-slate-600 uppercase">
                    Current Images (click × to remove)
                  </label>
                  <div className="flex flex-wrap gap-3 mt-2">
                    {existingImages.map((img, i) => (
                      <div key={i} className="relative w-16 h-16 rounded-xl overflow-hidden border">
                        <img src={resolveImageUrl(img.url)} alt="" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() =>
                            setExistingImages(existingImages.filter((_, idx) => idx !== i))
                          }
                          className="absolute top-0.5 right-0.5 bg-slate-900/75 text-white rounded-full p-0.5"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label className="text-xs font-semibold text-slate-600 uppercase">
                  Upload Images (Cloudinary)
                </label>
                <label className="mt-1 flex items-center gap-2 border border-dashed border-slate-300 rounded-xl px-3.5 py-2.5 text-xs text-slate-600 cursor-pointer hover:border-[#4F46E5]">
                  <Upload className="w-4 h-4 text-[#4F46E5]" />
                  <span>{files.length > 0 ? `${files.length} file(s) selected` : 'Choose image files...'}</span>
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => setFiles(Array.from(e.target.files || []))}
                  />
                </label>
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-600 uppercase">
                  Or Image URL(s) (one per line)
                </label>
                <textarea
                  rows={2}
                  value={form.imageUrlsText}
                  onChange={(e) => setForm({ ...form, imageUrlsText: e.target.value })}
                  placeholder="https://..."
                  className="mt-1 w-full border border-slate-200 rounded-xl px-3.5 py-2 text-xs outline-none focus:border-[#4F46E5]"
                />
              </div>

              <div className="sm:col-span-2 flex items-center gap-6">
                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.isFeatured}
                    onChange={(e) => setForm({ ...form, isFeatured: e.target.checked })}
                  />
                  Featured Product
                </label>
                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  />
                  Active in Storefront
                </label>
              </div>

              <div className="sm:col-span-2 flex justify-end gap-3 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-semibold"
                >
                  {saving ? 'Saving...' : editing ? 'Update Product' : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminProductsPage;
