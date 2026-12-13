import { Link } from 'react-router-dom';
import { Heart, ShoppingCart, Trash2, ArrowRight } from 'lucide-react';
import { useWishlist } from '../../context/WishlistContext';
import { useCart } from '../../context/CartContext';
import { formatINR, resolveImageUrl } from '../../utils/formatters';
import { PageSpinner } from '../../components/common/LoadingSkeleton';

const WishlistPage = () => {
  const { wishlist, loading, toggleWishlist } = useWishlist();
  const { addToCart } = useCart();

  const handleMoveToCart = async (product) => {
    await addToCart(product, 1);
    await toggleWishlist(product._id);
  };

  if (loading) return <PageSpinner label="Loading wishlist..." />;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-2xl sm:text-3xl font-bold text-[#0F172A] tracking-tight mb-6">
        My Wishlist ({wishlist.length})
      </h1>

      {wishlist.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-12 text-center">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center mx-auto mb-4">
            <Heart className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-[#0F172A]">Your wishlist is empty</h2>
          <p className="text-sm text-slate-500 mt-1.5">
            Save products you love by clicking the heart icon on any item.
          </p>
          <Link
            to="/products"
            className="mt-6 inline-flex items-center gap-2 bg-[#4F46E5] text-white font-semibold text-sm px-6 py-3 rounded-xl"
          >
            Explore Catalog
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {wishlist.map((product) => (
            <div
              key={product._id}
              className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-hidden flex flex-col"
            >
              <Link to={`/products/${product._id}`} className="aspect-[4/3] bg-slate-100 block">
                <img
                  src={resolveImageUrl(product.images?.[0]?.url)}
                  alt={product.name}
                  className="w-full h-full object-cover"
                />
              </Link>
              <div className="p-4 flex flex-col flex-1">
                <span className="text-xs font-medium text-[#4F46E5]">
                  {product.category?.name || product.brand}
                </span>
                <Link
                  to={`/products/${product._id}`}
                  className="font-bold text-sm text-[#0F172A] mt-1 line-clamp-2 hover:text-[#4F46E5]"
                >
                  {product.name}
                </Link>
                <div className="text-lg font-bold text-[#0F172A] mt-2">
                  {formatINR(product.price)}
                </div>

                <div className="mt-auto pt-4 flex items-center gap-2">
                  <button
                    type="button"
                    disabled={product.stock <= 0}
                    onClick={() => handleMoveToCart(product)}
                    className="flex-1 bg-[#4F46E5] hover:bg-[#4338CA] disabled:bg-slate-200 text-white text-xs font-semibold py-2.5 rounded-xl flex items-center justify-center gap-1.5 transition"
                  >
                    <ShoppingCart className="w-3.5 h-3.5" />
                    Move to Cart
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleWishlist(product._id)}
                    aria-label="Remove from wishlist"
                    className="p-2.5 rounded-xl border border-slate-200 text-slate-500 hover:text-rose-600 hover:border-rose-200 transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default WishlistPage;
