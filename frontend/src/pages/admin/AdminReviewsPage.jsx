import { useEffect, useState } from 'react';
import { Star, Eye, EyeOff, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import { formatShortDate, safeArray, getErrorMessage } from '../../utils/formatters';
import { PageSpinner } from '../../components/common/LoadingSkeleton';

const AdminReviewsPage = () => {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadReviews = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/reviews/admin/all');
      setReviews(safeArray(data?.reviews));
    } catch {
      toast.error('Failed to load reviews.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReviews();
  }, []);

  const handleModerate = async (rev) => {
    try {
      const { data } = await api.put(`/reviews/${rev._id}/moderate`, {
        isApproved: !rev.isApproved,
      });
      toast.success(data.message);
      loadReviews();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this review permanently?')) return;
    try {
      await api.delete(`/reviews/${id}`);
      toast.success('Review deleted.');
      loadReviews();
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  if (loading) return <PageSpinner label="Loading reviews..." />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-[#0F172A]">Customer Reviews</h1>
        <p className="text-sm text-slate-500">Moderate product ratings and verified buyer feedback</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm divide-y divide-slate-100">
        {reviews.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">No reviews submitted yet.</div>
        ) : (
          reviews.map((rev) => (
            <div
              key={rev._id}
              className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-sm text-[#0F172A]">
                    {rev.product?.name || 'Product'}
                  </span>
                  <span
                    className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                      rev.isApproved
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {rev.isApproved ? 'Published' : 'Hidden'}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <div className="flex items-center gap-0.5">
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
                  <span>by {rev.user?.name || 'Customer'}</span>
                  <span>• {formatShortDate(rev.createdAt)}</span>
                </div>

                {rev.title && <p className="font-semibold text-sm text-[#0F172A]">{rev.title}</p>}
                <p className="text-sm text-slate-600">{rev.comment}</p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => handleModerate(rev)}
                  className="inline-flex items-center gap-1.5 border border-slate-200 hover:bg-slate-50 text-xs font-semibold px-3 py-2 rounded-xl"
                >
                  {rev.isApproved ? (
                    <>
                      <EyeOff className="w-3.5 h-3.5" /> Hide
                    </>
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" /> Approve
                    </>
                  )}
                </button>
                <button
                  onClick={() => handleDelete(rev._id)}
                  className="p-2 rounded-xl border border-slate-200 text-slate-500 hover:text-rose-600 hover:border-rose-200"
                  aria-label="Delete review"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default AdminReviewsPage;
