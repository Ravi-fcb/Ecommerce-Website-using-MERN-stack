import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, Search, PackageOpen, ChevronLeft, ChevronRight } from 'lucide-react';
import api from '../../services/api';
import { safeArray } from '../../utils/formatters';
import ProductCard from '../../components/products/ProductCard';
import { ProductCardSkeleton } from '../../components/common/LoadingSkeleton';

const ProductsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ total: 0, page: 1, pages: 1, limit: 12 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const selectedCategory = searchParams.get('category') || 'all';
  const searchQuery = searchParams.get('search') || '';
  const sortOrder = searchParams.get('sort') || 'newest';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const inStockOnly = searchParams.get('inStock') === 'true';
  const featuredOnly = searchParams.get('featured') === 'true';
  const currentPage = Number(searchParams.get('page')) || 1;

  const [localSearch, setLocalSearch] = useState(searchQuery);
  const [localMin, setLocalMin] = useState(minPrice);
  const [localMax, setLocalMax] = useState(maxPrice);

  useEffect(() => {
    setLocalSearch(searchQuery);
  }, [searchQuery]);

  useEffect(() => {
    api
      .get('/categories')
      .then(({ data }) => setCategories(safeArray(data?.categories)))
      .catch(() => setCategories([]));
  }, []);

  const updateParam = (updates) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(updates).forEach(([k, v]) => {
      if (v === '' || v === null || v === undefined || v === false || v === 'all') {
        next.delete(k);
      } else {
        next.set(k, String(v));
      }
    });
    if (!('page' in updates)) {
      next.delete('page');
    }
    setSearchParams(next);
  };

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {
        page: currentPage,
        limit: 12,
        sort: sortOrder,
      };
      if (selectedCategory !== 'all') params.category = selectedCategory;
      if (searchQuery) params.search = searchQuery;
      if (minPrice) params.minPrice = minPrice;
      if (maxPrice) params.maxPrice = maxPrice;
      if (inStockOnly) params.inStock = 'true';
      if (featuredOnly) params.featured = 'true';

      const { data } = await api.get('/products', { params });
      setProducts(safeArray(data?.products));
      setPagination(data?.pagination || { total: 0, page: 1, pages: 1, limit: 12 });
    } catch {
      setError('Could not load products. Please try again.');
      setProducts([]);
    } finally {
      setLoading(false);
    }
  }, [
    currentPage,
    sortOrder,
    selectedCategory,
    searchQuery,
    minPrice,
    maxPrice,
    inStockOnly,
    featuredOnly,
  ]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    updateParam({ search: localSearch.trim() });
  };

  const applyPriceFilter = () => {
    updateParam({ minPrice: localMin, maxPrice: localMax });
  };

  const resetFilters = () => {
    setLocalSearch('');
    setLocalMin('');
    setLocalMax('');
    setSearchParams({});
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Top Heading + Search & Sort */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight">
            Product Catalog
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Showing {pagination.total} {pagination.total === 1 ? 'product' : 'products'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Search products..."
              className="bg-white border border-slate-200 rounded-xl pl-9 pr-3.5 py-2 text-sm text-[#0F172A] placeholder-slate-400 outline-none focus:border-[#4F46E5] w-52 sm:w-60"
            />
          </form>

          <select
            value={sortOrder}
            onChange={(e) => updateParam({ sort: e.target.value })}
            aria-label="Sort products"
            className="bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-sm font-medium text-[#0F172A] outline-none focus:border-[#4F46E5]"
          >
            <option value="newest">Newest Arrivals</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
            <option value="rating">Highest Rated</option>
            <option value="bestselling">Best Selling</option>
          </select>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-7 items-start">
        {/* Left Filter Sidebar */}
        <aside className="w-full lg:w-64 shrink-0 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-sm text-[#0F172A]">
              <SlidersHorizontal className="w-4 h-4 text-slate-600" />
              Filters
            </div>
            {(selectedCategory !== 'all' ||
              searchQuery ||
              minPrice ||
              maxPrice ||
              inStockOnly ||
              featuredOnly) && (
              <button
                onClick={resetFilters}
                className="text-xs font-semibold text-[#4F46E5] hover:underline"
              >
                Reset
              </button>
            )}
          </div>

          {/* Categories */}
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2.5">
              Category
            </h3>
            <div className="space-y-1">
              <button
                onClick={() => updateParam({ category: 'all' })}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm transition ${
                  selectedCategory === 'all'
                    ? 'bg-[#EEF2FF] text-[#4F46E5] font-semibold'
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <span>All Categories</span>
              </button>
              {categories.map((cat) => {
                const active = selectedCategory === cat.slug || selectedCategory === cat._id;
                return (
                  <button
                    key={cat._id}
                    onClick={() => updateParam({ category: cat.slug })}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-sm transition ${
                      active
                        ? 'bg-[#EEF2FF] text-[#4F46E5] font-semibold'
                        : 'text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <span className="truncate pr-2 text-left">{cat.name}</span>
                    <span className="text-xs text-slate-400 font-medium">{cat.productCount || 0}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Price Range */}
          <div>
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2.5">
              Price Range (INR)
            </h3>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min="0"
                placeholder="Min"
                value={localMin}
                onChange={(e) => setLocalMin(e.target.value)}
                onBlur={applyPriceFilter}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm outline-none focus:border-[#4F46E5]"
              />
              <input
                type="number"
                min="0"
                placeholder="Max"
                value={localMax}
                onChange={(e) => setLocalMax(e.target.value)}
                onBlur={applyPriceFilter}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm outline-none focus:border-[#4F46E5]"
              />
            </div>
            <button
              type="button"
              onClick={applyPriceFilter}
              className="mt-2 w-full py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700 transition"
            >
              Apply Price
            </button>
          </div>

          {/* Toggles */}
          <div className="space-y-2.5 pt-1">
            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={inStockOnly}
                onChange={(e) => updateParam({ inStock: e.target.checked })}
                className="rounded border-slate-300 text-[#4F46E5] focus:ring-[#4F46E5]"
              />
              In Stock Only
            </label>
            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={featuredOnly}
                onChange={(e) => updateParam({ featured: e.target.checked })}
                className="rounded border-slate-300 text-[#4F46E5] focus:ring-[#4F46E5]"
              />
              Featured Only
            </label>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="flex-1 w-full">
          {error ? (
            <div className="bg-white rounded-2xl border border-rose-200 p-10 text-center">
              <p className="text-rose-600 font-medium">{error}</p>
              <button
                onClick={fetchProducts}
                className="mt-4 px-5 py-2 rounded-xl bg-[#4F46E5] text-white text-sm font-semibold"
              >
                Retry
              </button>
            </div>
          ) : loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, idx) => (
                <ProductCardSkeleton key={idx} />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200/80 p-12 text-center">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
                <PackageOpen className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-[#0F172A]">No matching products</h3>
              <p className="text-sm text-slate-500 mt-1">
                Try clearing some filters or searching with different keywords.
              </p>
              <button
                onClick={resetFilters}
                className="mt-5 px-5 py-2.5 rounded-xl bg-[#4F46E5] text-white text-sm font-semibold hover:bg-[#4338CA] transition"
              >
                Clear All Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
                {products.map((product) => (
                  <ProductCard key={product._id} product={product} />
                ))}
              </div>

              {/* Pagination */}
              {pagination.pages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-2">
                  <button
                    disabled={currentPage <= 1}
                    onClick={() => updateParam({ page: currentPage - 1 })}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm font-medium disabled:opacity-40 hover:bg-slate-50"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    Prev
                  </button>
                  {Array.from({ length: pagination.pages }).map((_, idx) => {
                    const p = idx + 1;
                    return (
                      <button
                        key={p}
                        onClick={() => updateParam({ page: p })}
                        className={`w-9 h-9 rounded-xl text-sm font-semibold transition ${
                          p === currentPage
                            ? 'bg-[#4F46E5] text-white'
                            : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {p}
                      </button>
                    );
                  })}
                  <button
                    disabled={currentPage >= pagination.pages}
                    onClick={() => updateParam({ page: currentPage + 1 })}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm font-medium disabled:opacity-40 hover:bg-slate-50"
                  >
                    Next
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ProductsPage;
