import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import toast from 'react-hot-toast';
import api from '../services/api';
import { useAuth } from './AuthContext';
import { getErrorMessage } from '../utils/formatters';

const CartContext = createContext(null);
const GUEST_CART_KEY = 'nexcart_guest_cart';

const emptyCart = {
  items: [],
  itemCount: 0,
  subtotal: 0,
  discountAmount: 0,
  taxAmount: 0,
  shippingCost: 0,
  totalAmount: 0,
  couponCode: '',
  notices: [],
};

const computeGuestTotals = (items) => {
  const subtotal = items.reduce((sum, i) => sum + (i.product?.price || 0) * i.quantity, 0);
  const taxAmount = Math.round(subtotal * 0.18);
  const shippingCost = subtotal === 0 || subtotal >= 999 ? 0 : 99;
  return {
    items: items.map((i) => ({
      _id: i.product._id,
      product: i.product,
      quantity: i.quantity,
      price: i.product.price,
      itemTotal: i.product.price * i.quantity,
    })),
    itemCount: items.reduce((sum, i) => sum + i.quantity, 0),
    subtotal,
    discountAmount: 0,
    taxAmount,
    shippingCost,
    totalAmount: subtotal + taxAmount + shippingCost,
    couponCode: '',
    notices: [],
  };
};

export const CartProvider = ({ children }) => {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [cart, setCart] = useState(emptyCart);
  const [cartLoading, setCartLoading] = useState(false);

  const loadGuestCart = useCallback(() => {
    try {
      const raw = localStorage.getItem(GUEST_CART_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      setCart(computeGuestTotals(Array.isArray(parsed) ? parsed : []));
    } catch {
      setCart(emptyCart);
    }
  }, []);

  const syncGuestCartToServer = useCallback(async () => {
    try {
      const raw = localStorage.getItem(GUEST_CART_KEY);
      const guestItems = raw ? JSON.parse(raw) : [];
      if (Array.isArray(guestItems) && guestItems.length > 0) {
        for (const item of guestItems) {
          if (item.product?._id && item.quantity > 0) {
            await api.post('/cart', {
              productId: item.product._id,
              quantity: item.quantity,
            }).catch(() => {});
          }
        }
        localStorage.removeItem(GUEST_CART_KEY);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  const fetchCart = useCallback(async () => {
    if (!isAuthenticated) {
      loadGuestCart();
      return;
    }
    setCartLoading(true);
    try {
      await syncGuestCartToServer();
      const { data } = await api.get('/cart');
      setCart(data?.cart || emptyCart);
    } catch {
      setCart(emptyCart);
    } finally {
      setCartLoading(false);
    }
  }, [isAuthenticated, loadGuestCart, syncGuestCartToServer]);

  useEffect(() => {
    if (!authLoading) {
      fetchCart();
    }
  }, [authLoading, fetchCart]);

  const addToCart = async (product, quantity = 1) => {
    if (!product || !product._id) return;

    if (!isAuthenticated) {
      try {
        const raw = localStorage.getItem(GUEST_CART_KEY);
        const items = raw ? JSON.parse(raw) : [];
        const existing = items.find((i) => i.product._id === product._id);
        const desiredQty = (existing ? existing.quantity : 0) + quantity;
        if (desiredQty > product.stock) {
          toast.error(`Only ${product.stock} unit(s) available in stock.`);
          return;
        }
        if (existing) {
          existing.quantity = desiredQty;
        } else {
          items.push({ product, quantity });
        }
        localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
        setCart(computeGuestTotals(items));
        toast.success(`${product.name} added to cart`);
      } catch {
        toast.error('Could not update cart');
      }
      return;
    }

    try {
      const { data } = await api.post('/cart', { productId: product._id, quantity });
      setCart(data.cart);
      toast.success(`${product.name} added to cart`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const updateQuantity = async (itemId, quantity) => {
    if (!isAuthenticated) {
      const raw = localStorage.getItem(GUEST_CART_KEY);
      let items = raw ? JSON.parse(raw) : [];
      if (quantity <= 0) {
        items = items.filter((i) => i.product._id !== itemId);
      } else {
        items = items.map((i) =>
          i.product._id === itemId
            ? { ...i, quantity: Math.min(quantity, i.product.stock || quantity) }
            : i
        );
      }
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
      setCart(computeGuestTotals(items));
      return;
    }

    try {
      const { data } = await api.put(`/cart/${itemId}`, { quantity });
      setCart(data.cart);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const removeFromCart = async (itemId) => {
    if (!isAuthenticated) {
      const raw = localStorage.getItem(GUEST_CART_KEY);
      const items = (raw ? JSON.parse(raw) : []).filter((i) => i.product._id !== itemId);
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
      setCart(computeGuestTotals(items));
      toast.success('Item removed from cart');
      return;
    }

    try {
      const { data } = await api.delete(`/cart/${itemId}`);
      setCart(data.cart);
      toast.success('Item removed from cart');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const applyCoupon = async (code) => {
    if (!isAuthenticated) {
      toast.error('Please sign in to apply a coupon code.');
      return false;
    }
    try {
      const { data } = await api.post('/cart/coupon', { code });
      setCart(data.cart);
      toast.success(data.message);
      return true;
    } catch (err) {
      toast.error(getErrorMessage(err));
      return false;
    }
  };

  const clearLocalCartState = () => {
    localStorage.removeItem(GUEST_CART_KEY);
    setCart(emptyCart);
  };

  return (
    <CartContext.Provider
      value={{
        cart,
        cartLoading,
        addToCart,
        updateQuantity,
        removeFromCart,
        applyCoupon,
        refreshCart: fetchCart,
        clearLocalCartState,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
};
