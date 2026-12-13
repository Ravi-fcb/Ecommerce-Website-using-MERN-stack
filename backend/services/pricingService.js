const Coupon = require('../models/Coupon');

const FREE_SHIPPING_THRESHOLD = 999;
const STANDARD_SHIPPING_COST = 99;
const GST_RATE = 0.18;

const validateCouponForSubtotal = async (couponCode, subtotal) => {
  if (!couponCode) {
    return { coupon: null, discountAmount: 0, error: null };
  }

  const normalizedCode = String(couponCode).trim().toUpperCase();
  const coupon = await Coupon.findOne({ code: normalizedCode });

  if (!coupon || !coupon.isActive) {
    return { coupon: null, discountAmount: 0, error: 'Invalid or inactive coupon code.' };
  }

  if (coupon.expiryDate && new Date(coupon.expiryDate) < new Date()) {
    return { coupon: null, discountAmount: 0, error: 'This coupon has expired.' };
  }

  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
    return { coupon: null, discountAmount: 0, error: 'This coupon usage limit has been reached.' };
  }

  if (subtotal < coupon.minOrderAmount) {
    return {
      coupon: null,
      discountAmount: 0,
      error: `Minimum order of ₹${coupon.minOrderAmount.toLocaleString('en-IN')} required for ${coupon.code}.`,
    };
  }

  let discountAmount = 0;
  if (coupon.discountType === 'percentage') {
    discountAmount = Math.round((subtotal * coupon.discountValue) / 100);
    if (coupon.maxDiscountAmount !== null && coupon.maxDiscountAmount > 0) {
      discountAmount = Math.min(discountAmount, coupon.maxDiscountAmount);
    }
  } else {
    discountAmount = Math.round(coupon.discountValue);
  }

  discountAmount = Math.min(discountAmount, subtotal);
  return { coupon, discountAmount, error: null };
};

const calculateOrderTotals = async (items, couponCode = '') => {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const { coupon, discountAmount, error: couponError } = await validateCouponForSubtotal(
    couponCode,
    subtotal
  );

  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const taxAmount = Math.round(discountedSubtotal * GST_RATE);
  const shippingCost =
    subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_COST;
  const totalAmount = discountedSubtotal + taxAmount + shippingCost;

  return {
    subtotal,
    discountAmount,
    taxAmount,
    shippingCost,
    totalAmount,
    couponCode: coupon ? coupon.code : '',
    coupon,
    couponError,
  };
};

module.exports = {
  FREE_SHIPPING_THRESHOLD,
  STANDARD_SHIPPING_COST,
  GST_RATE,
  validateCouponForSubtotal,
  calculateOrderTotals,
};
