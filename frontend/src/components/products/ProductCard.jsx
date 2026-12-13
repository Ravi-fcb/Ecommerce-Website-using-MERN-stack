import { Link } from 'react-router-dom';
import { Heart, ShoppingCart, Star } from 'lucide-react';
import { formatINR, resolveImageUrl } from '../../utils/formatters';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';

const ProductCard = ({ product }) => {
  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();

  if (!product) return null;

  const wishlisted = isInWishlist(product._id);
  const imageUrl = resolveImageUrl(product.images?.[0]?.url);
  const categoryName = product.category?.name || 'Collection';
  const discount = product.discountPercentage || 0;
  const rating = Number(product.averageRating || 0);
  const reviewsCount = product.numReviews || 0;

  return (
    <div className="group bg-white rounded-2xl border border-slate-200/80 shadow-sm hover:shadow-md transition-all duration-200 overflow-hidden flex flex-col">
      {/* Product Image */}
      <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
        <Link to={`/products/${product._id}`} className="block w-full h-full">
          <img
            src={imageUrl}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </Link>

        {discount > 0 && (
          <span className="absolute top-3 left-3 bg-[#E11D48] text-white text-xs font-bold px-2.5 py-1 rounded-full shadow-sm">
            -{discount}%
          </span>
        )}

        <button
          type="button"
          onClick={() => toggleWishlist(product._id)}
          aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/95 shadow-sm flex items-center justify-center hover:scale-105 transition"
        >
          <Heart
            className={`w-4 h-4 transition ${
              wishlisted ? 'fill-rose-500 text-rose-500' : 'text-slate-600'
            }`}
          />
        </button>
      </div>

      {/* Card Body */}
      <div className="p-4 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-medium text-[#4F46E5] truncate">{categoryName}</span>
          <span className="text-slate-400 truncate">{product.brand}</span>
        </div>

        <Link to={`/products/${product._id}`} className="mt-1.5 block">
          <h3 className="text-[15px] font-bold text-[#0F172A] leading-snug line-clamp-2 group-hover:text-[#4F46E5] transition min-h-[2.6rem]">
            {product.name}
          </h3>
        </Link>

        <div className="mt-2 flex items-center gap-1.5 text-xs">
          <div className="flex items-center gap-0.5 text-amber-400">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star
                key={star}
                className={`w-3.5 h-3.5 ${
                  star <= Math.round(rating || 5)
                    ? 'fill-amber-400 text-amber-400'
                    : 'text-slate-200 fill-slate-200'
                }`}
              />
            ))}
          </div>
          <span className="text-slate-500 font-medium">
            {rating > 0 ? rating.toFixed(1) : 'New'} ({reviewsCount})
          </span>
        </div>

        <div className="mt-auto pt-4 flex items-end justify-between gap-2">
          <div>
            <div className="text-lg font-bold text-[#0F172A] leading-none">
              {formatINR(product.price)}
            </div>
            {product.originalPrice > product.price && (
              <div className="text-xs text-slate-400 line-through mt-1">
                {formatINR(product.originalPrice)}
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={product.stock <= 0}
            onClick={() => addToCart(product, 1)}
            className="inline-flex items-center gap-1.5 bg-[#0F172A] hover:bg-[#1E293B] disabled:bg-slate-200 disabled:text-slate-500 text-white text-xs font-semibold px-3.5 py-2 rounded-xl transition shrink-0"
          >
            <ShoppingCart className="w-3.5 h-3.5" />
            {product.stock > 0 ? 'Add' : 'Sold Out'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProductCard;
