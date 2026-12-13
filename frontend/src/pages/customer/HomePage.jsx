import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles, Truck, ShieldCheck, Zap } from 'lucide-react';
import api from '../../services/api';
import { resolveImageUrl, safeArray } from '../../utils/formatters';
import ProductCard from '../../components/products/ProductCard';
import { ProductCardSkeleton } from '../../components/common/LoadingSkeleton';

const HomePage = () => {
  const [categories, setCategories] = useState([]);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [bestSellers, setBestSellers] = useState([]);
  const [newArrivals, setNewArrivals] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadHomeData = async () => {
      setLoading(true);
      try {
        const [catRes, featRes, bestRes, newRes] = await Promise.all([
          api.get('/categories'),
          api.get('/products?featured=true&limit=4'),
          api.get('/products?sort=bestselling&limit=4'),
          api.get('/products?sort=newest&limit=4'),
        ]);
        if (!active) return;
        setCategories(safeArray(catRes.data?.categories));
        setFeaturedProducts(safeArray(featRes.data?.products));
        setBestSellers(safeArray(bestRes.data?.products));
        setNewArrivals(safeArray(newRes.data?.products));
      } catch {
        // Gracefully fall back to empty arrays
      } finally {
        if (active) setLoading(false);
      }
    };
    loadHomeData();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-14">
      {/* A. Hero Section */}
      <section className="relative bg-[#0F172A] rounded-2xl overflow-hidden text-white shadow-sm border border-slate-800">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center">
          <div className="lg:col-span-7 p-8 sm:p-12 lg:p-14 space-y-6">
            <span className="inline-flex items-center gap-2 bg-white/10 text-indigo-200 text-xs font-semibold px-3.5 py-1.5 rounded-full">
              <Sparkles className="w-3.5 h-3.5 text-[#6366F1]" />
              Curated 2026 Collection
            </span>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.1]">
              Precision Gear for Modern Work & Living
            </h1>
            <p className="text-slate-300 text-base sm:text-lg max-w-xl leading-relaxed">
              Discover flagship electronics, studio-grade audio, ergonomic workspace essentials, and
              everyday carry crafted to perform.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                to="/products"
                className="inline-flex items-center gap-2 bg-[#4F46E5] hover:bg-[#4338CA] text-white font-semibold text-sm px-6 py-3 rounded-xl shadow-sm transition"
              >
                Shop Now
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/products?featured=true"
                className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/15 text-white font-semibold text-sm px-6 py-3 rounded-xl transition"
              >
                Explore Featured
              </Link>
            </div>
            <div className="flex flex-wrap items-center gap-6 pt-4 text-xs text-slate-400">
              <span className="inline-flex items-center gap-1.5">
                <Truck className="w-4 h-4 text-indigo-400" />
                Free shipping above ₹999
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                100% Authentic Warranty
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 h-64 sm:h-80 lg:h-full min-h-[320px] relative">
            <img
              src="https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=1000&q=80"
              alt="NexCart Flagship Collection"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-[#0F172A] via-[#0F172A]/20 to-transparent" />
          </div>
        </div>
      </section>

      {/* B. Shop by Category */}
      <section>
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-[#0F172A] tracking-tight">Shop by Category</h2>
            <p className="text-sm text-slate-500 mt-1">
              Explore curated collections across every department
            </p>
          </div>
          <Link
            to="/products"
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#4F46E5] hover:text-[#4338CA] shrink-0"
          >
            View all
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {categories.slice(0, 5).map((cat) => (
            <Link
              key={cat._id}
              to={`/products?category=${cat.slug}`}
              className="group relative aspect-[4/3] rounded-2xl overflow-hidden bg-slate-200 shadow-sm"
            >
              <img
                src={resolveImageUrl(cat.image?.url)}
                alt={cat.name}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent" />
              <div className="absolute bottom-3.5 left-4 right-4 text-white">
                <div className="font-bold text-sm sm:text-base leading-tight">{cat.name}</div>
                <div className="text-xs text-slate-200 mt-0.5">
                  {cat.productCount || 0} products
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* C. Featured Products */}
      <section>
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-[#0F172A] tracking-tight">Featured Products</h2>
            <p className="text-sm text-slate-500 mt-1">
              Hand-picked bestsellers loved by customers
            </p>
          </div>
          <Link
            to="/products?featured=true"
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#4F46E5] hover:text-[#4338CA] shrink-0"
          >
            See more
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {loading
            ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
            : featuredProducts.map((product) => <ProductCard key={product._id} product={product} />)}
        </div>
      </section>

      {/* D1. Promotional Banner */}
      <section className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="space-y-2 max-w-xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#4F46E5]">
            <Zap className="w-4 h-4" />
            Member Launch Offer
          </div>
          <h3 className="text-2xl font-bold text-[#0F172A]">
            Save 10% on your first order with code <span className="text-[#4F46E5]">WELCOME10</span>
          </h3>
          <p className="text-sm text-slate-500">
            Valid on orders above ₹1,999 across Electronics, Audio, Footwear, and Workspace gear.
          </p>
        </div>
        <Link
          to="/products"
          className="inline-flex items-center gap-2 bg-[#0F172A] hover:bg-[#1E293B] text-white font-semibold text-sm px-6 py-3 rounded-xl transition shrink-0"
        >
          Browse Deals
          <ArrowRight className="w-4 h-4" />
        </Link>
      </section>

      {/* D2. Trending & Best Sellers */}
      <section>
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-[#0F172A] tracking-tight">Best Sellers</h2>
            <p className="text-sm text-slate-500 mt-1">Most ordered gear across India this month</p>
          </div>
          <Link
            to="/products?sort=bestselling"
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#4F46E5] hover:text-[#4338CA] shrink-0"
          >
            View all
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {loading
            ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
            : bestSellers.map((product) => <ProductCard key={product._id} product={product} />)}
        </div>
      </section>

      {/* D3. New Arrivals */}
      <section>
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-[#0F172A] tracking-tight">New Arrivals</h2>
            <p className="text-sm text-slate-500 mt-1">Freshly stocked releases in our catalog</p>
          </div>
          <Link
            to="/products?sort=newest"
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#4F46E5] hover:text-[#4338CA] shrink-0"
          >
            See all new
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {loading
            ? Array.from({ length: 4 }).map((_, i) => <ProductCardSkeleton key={i} />)
            : newArrivals.map((product) => <ProductCard key={product._id} product={product} />)}
        </div>
      </section>
    </div>
  );
};

export default HomePage;
