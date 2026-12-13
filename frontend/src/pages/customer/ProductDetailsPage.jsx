import { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Star,
  CheckCircle2,
  XCircle,
  Minus,
  Plus,
  ShoppingCart,
  Heart,
  Truck,
  ShieldCheck,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { formatINR, formatShortDate, resolveImageUrl, safeArray, getErrorMessage } from '../../utils/formatters';
import { useCart } from '../../context/CartContext';
import { useWishlist } from '../../context/WishlistContext';
import { useAuth } from '../../context/AuthContext';
import ProductCard from '../../components/products/ProductCard';
import { PageSpinner } from '../../components/common/LoadingSkeleton';

const ProductDetailsPage = () => {
  const { id } = useParams();
  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { isAuthenticated } = useAuth();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Review form state
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadProduct = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get(`/products/${id}`);
      setProduct(data.product);
      setRelated(safeArray(data.relatedProducts));
      setSelectedImage(0);
      setQuantity(1);

      if (data.product?._id) {
        const revRes = await api.get(`/reviews/${data.product._id}`);
        setReviews(safeArray(revRes.data?.reviews));
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Product could not be loaded.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadProduct();
  }, [loadProduct]);

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) {
      toast.error('Please sign in to submit a review.');
      return;
    }
    setSubmittingReview(true);
    try {
      const { data } = await api.post('/reviews', {
        productId: product._id,
        rating,
        title: reviewTitle,
        comment: reviewComment,
      });
      toast.success(data.message || 'Review submitted!');
      setReviewTitle('');
      setReviewComment('');
      loadProduct();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) return <PageSpinner label="Loading product details..." />;

  if (error || !product) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-16 text-center">
        <div className="bg-white rounded-2xl border border-slate-200 p-10 max-w-md mx-auto">
          <h2 className="text-xl font-bold text-[#0F172A]">Product Unavailable</h2>
          <p className="text-sm text-slate-500 mt-2">{error || 'This product does not exist.'}</p>
          <Link
            to="/products"
            className="mt-6 inline-flex items-center gap-2 bg-[#4F46E5] text-white text-sm font-semibold px-5 py-2.5 rounded-xl"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Catalog
          </Link>
        </div>
      </div>
    );
  }

  const images = safeArray(product.images);
  const activeImgUrl = resolveImageUrl(images[selectedImage]?.url);
  const savings = Math.max(0, (product.originalPrice || 0) - (product.price || 0));
  const wishlisted = isInWishlist(product._id);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      <Link
        to="/products"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-[#0F172A] transition"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Catalog
      </Link>

      {/* Main Product Showcase Card */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 lg:p-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          {/* LEFT: Gallery */}
          <div className="lg:col-span-6 space-y-4">
            <div className="aspect-square rounded-2xl overflow-hidden bg-slate-100 border border-slate-100">
              <img
                src={activeImgUrl}
                alt={product.name}
                className="w-full h-full object-cover"
              />
            </div>

            {images.length > 1 && (
              <div className="flex items-center gap-3 overflow-x-auto pb-1">
                {images.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedImage(idx)}
                    className={`w-20 h-20 rounded-xl overflow-hidden border-2 shrink-0 transition ${
                      selectedImage === idx
                        ? 'border-[#4F46E5] ring-2 ring-indigo-100'
                        : 'border-slate-200 opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={resolveImageUrl(img.url)}
                      alt={`${product.name} ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* RIGHT: Details & Actions */}
          <div className="lg:col-span-6 space-y-5">
            <div className="text-xs font-bold uppercase tracking-wider text-[#4F46E5]">
              {product.category?.name || 'Collection'} • {product.brand} •{' '}
              <span className="text-slate-400 font-semibold">SKU: {product.sku}</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0F172A] tracking-tight">
              {product.name}
            </h1>

            <div className="flex items-center gap-3 text-sm">
              <div className="flex items-center gap-0.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    className={`w-4 h-4 ${
                      star <= Math.round(product.averageRating || 5)
                        ? 'fill-amber-400 text-amber-400'
                        : 'text-slate-200 fill-slate-200'
                    }`}
                  />
                ))}
              </div>
              <span className="font-semibold text-[#0F172A]">
                {product.averageRating > 0 ? product.averageRating.toFixed(1) : 'New'}
              </span>
              <span className="text-slate-400">({product.numReviews || 0})</span>
              <span className="text-slate-300">•</span>
              <span className="text-slate-500">{product.soldCount || 0} sold</span>
            </div>

            <hr className="border-slate-100" />

            <div className="flex flex-wrap items-baseline gap-3">
              <span className="text-3xl font-extrabold text-[#0F172A]">
                {formatINR(product.price)}
              </span>
              {product.originalPrice > product.price && (
                <span className="text-lg text-slate-400 line-through">
                  {formatINR(product.originalPrice)}
                </span>
              )}
              {savings > 0 && (
                <span className="inline-flex items-center bg-emerald-50 text-emerald-700 text-xs font-bold px-2.5 py-1 rounded-full">
                  Save {formatINR(savings)}
                </span>
              )}
            </div>

            <p className="text-slate-600 text-sm sm:text-base leading-relaxed">
              {product.description}
            </p>

            {/* Stock Indicator */}
            <div>
              {product.stock > 0 ? (
                <span className="inline-flex items-center gap-1.5 bg-emerald-50 text-emerald-700 text-xs font-semibold px-3 py-1.5 rounded-full">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  In Stock ({product.stock} available)
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 bg-rose-50 text-rose-700 text-xs font-semibold px-3 py-1.5 rounded-full">
                  <XCircle className="w-3.5 h-3.5" />
                  Currently Out of Stock
                </span>
              )}
            </div>

            {/* Quantity + Add to Cart + Wishlist */}
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <div className="inline-flex items-center border border-slate-200 rounded-xl bg-[#F8FAFC] h-12 px-2">
                <button
                  type="button"
                  disabled={quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-2 text-slate-600 hover:text-[#0F172A] disabled:opacity-30"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-10 text-center font-semibold text-sm">{quantity}</span>
                <button
                  type="button"
                  disabled={quantity >= product.stock}
                  onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                  className="p-2 text-slate-600 hover:text-[#0F172A] disabled:opacity-30"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={() => addToCart(product, quantity)}
                className="flex-1 min-w-[180px] h-12 bg-[#4F46E5] hover:bg-[#4338CA] disabled:bg-slate-200 disabled:text-slate-500 text-white font-semibold text-sm rounded-xl flex items-center justify-center gap-2 shadow-sm transition"
              >
                <ShoppingCart className="w-4 h-4" />
                {product.stock > 0 ? 'Add to Cart' : 'Out of Stock'}
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product._id)}
                aria-label="Toggle wishlist"
                className={`w-12 h-12 rounded-xl border flex items-center justify-center transition ${
                  wishlisted
                    ? 'border-rose-200 bg-rose-50 text-rose-600'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                }`}
              >
                <Heart className={`w-5 h-5 ${wishlisted ? 'fill-rose-500' : ''}`} />
              </button>
            </div>

            <hr className="border-slate-100" />

            <div className="flex flex-wrap items-center gap-6 text-xs text-slate-500">
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#4F46E5]" />
                Free shipping above ₹999
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                100% Authentic Warranty
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Specifications & Customer Reviews */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Specifications */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 h-fit">
          <h2 className="text-lg font-bold text-[#0F172A] mb-4">Technical Specifications</h2>
          {safeArray(product.specifications).length === 0 ? (
            <p className="text-sm text-slate-500">Standard manufacturer specifications apply.</p>
          ) : (
            <dl className="divide-y divide-slate-100">
              {product.specifications.map((spec, i) => (
                <div key={i} className="py-3 flex justify-between gap-4 text-sm">
                  <dt className="text-slate-500 font-medium">{spec.key}</dt>
                  <dd className="text-[#0F172A] font-semibold text-right">{spec.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        {/* Customer Reviews */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-[#0F172A]">
              Customer Reviews ({reviews.length})
            </h2>
          </div>

          {reviews.length === 0 ? (
            <p className="text-sm text-slate-500">
              No reviews yet. Be the first verified buyer to review this product.
            </p>
          ) : (
            <div className="space-y-4">
              {reviews.map((rev) => (
                <div key={rev._id} className="p-4 rounded-xl bg-[#F8FAFC] border border-slate-100">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-sm text-[#0F172A]">
                        {rev.user?.name || 'Customer'}
                      </span>
                      {rev.isVerifiedPurchase && (
                        <span className="text-[11px] font-semibold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full">
                          Verified Purchase
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-slate-400">{formatShortDate(rev.createdAt)}</span>
                  </div>
                  <div className="flex items-center gap-0.5 mt-1.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-3.5 h-3.5 ${
                          s <= rev.rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-200 fill-slate-200'
                        }`}
                      />
                    ))}
                  </div>
                  {rev.title && (
                    <p className="font-semibold text-sm text-[#0F172A] mt-2">{rev.title}</p>
                  )}
                  <p className="text-sm text-slate-600 mt-1">{rev.comment}</p>
                </div>
              ))}
            </div>
          )}

          {/* Write a review */}
          {isAuthenticated && (
            <form onSubmit={handleReviewSubmit} className="pt-4 border-t border-slate-100 space-y-3">
              <h3 className="text-sm font-bold text-[#0F172A]">Write a Review</h3>
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-slate-500">Rating:</span>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="p-0.5"
                  >
                    <Star
                      className={`w-5 h-5 ${
                        star <= rating
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-slate-300'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                placeholder="Review headline (optional)"
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm outline-none focus:border-[#4F46E5]"
              />
              <textarea
                required
                rows={3}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share your experience with this product (verified purchasers only)..."
                className="w-full border border-slate-200 rounded-xl px-3.5 py-2 text-sm outline-none focus:border-[#4F46E5]"
              />
              <button
                type="submit"
                disabled={submittingReview}
                className="bg-[#0F172A] hover:bg-[#1E293B] text-white text-xs font-semibold px-5 py-2.5 rounded-xl transition"
              >
                {submittingReview ? 'Submitting...' : 'Submit Review'}
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <section>
          <h2 className="text-xl font-bold text-[#0F172A] mb-5">Related Products</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {related.map((item) => (
              <ProductCard key={item._id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
};

export default ProductDetailsPage;
