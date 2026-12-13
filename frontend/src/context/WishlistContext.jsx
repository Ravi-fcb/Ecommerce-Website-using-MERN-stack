import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from './AuthContext';
import { getErrorMessage, safeArray } from '../utils/formatters';

const WishlistContext = createContext(null);

export const WishlistProvider = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchWishlist = useCallback(async () => {
    if (!isAuthenticated) {
      setWishlist([]);
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.get('/wishlist');
      setWishlist(safeArray(data?.products));
    } catch {
      setWishlist([]);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchWishlist();
  }, [fetchWishlist]);

  const isInWishlist = (productId) =>
    wishlist.some((p) => String(p._id || p) === String(productId));

  const toggleWishlist = async (productId) => {
    if (!isAuthenticated) {
      toast.error('Please sign in to save items to your wishlist.');
      return;
    }
    try {
      if (isInWishlist(productId)) {
        const { data } = await api.delete(`/wishlist/${productId}`);
        setWishlist(safeArray(data?.products));
        toast.success('Removed from wishlist');
      } else {
        const { data } = await api.post('/wishlist', { productId });
        setWishlist(safeArray(data?.products));
        toast.success('Added to wishlist');
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <WishlistContext.Provider
      value={{
        wishlist,
        loading,
        isInWishlist,
        toggleWishlist,
        refreshWishlist: fetchWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used inside WishlistProvider');
  return ctx;
};
