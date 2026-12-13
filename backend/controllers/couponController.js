const Coupon = require('../models/Coupon');
const asyncHandler = require('../utils/asyncHandler');

exports.getCoupons = asyncHandler(async (req, res) => {
  const isAdmin = req.user?.role === 'admin';
  const filter = isAdmin ? {} : { isActive: true, expiryDate: { $gt: new Date() } };

  const coupons = await Coupon.find(filter).sort({ createdAt: -1 }).lean();
  res.json({ success: true, coupons });
});

exports.createCoupon = asyncHandler(async (req, res) => {
  const {
    code,
    description,
    discountType,
    discountValue,
    minOrderAmount,
    maxDiscountAmount,
    expiryDate,
    usageLimit,
    isActive,
  } = req.body;

  const normalizedCode = String(code).trim().toUpperCase();
  const existing = await Coupon.findOne({ code: normalizedCode });
  if (existing) {
    return res.status(409).json({ success: false, message: 'Coupon code already exists.' });
  }

  const coupon = await Coupon.create({
    code: normalizedCode,
    description: description || '',
    discountType,
    discountValue: Number(discountValue),
    minOrderAmount: Number(minOrderAmount || 0),
    maxDiscountAmount: maxDiscountAmount ? Number(maxDiscountAmount) : null,
    expiryDate: new Date(expiryDate),
    usageLimit: usageLimit ? Number(usageLimit) : null,
    isActive: isActive !== undefined ? Boolean(isActive) : true,
  });

  res.status(201).json({
    success: true,
    message: 'Coupon created successfully.',
    coupon,
  });
});

exports.updateCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) {
    return res.status(404).json({ success: false, message: 'Coupon not found.' });
  }

  const {
    code,
    description,
    discountType,
    discountValue,
    minOrderAmount,
    maxDiscountAmount,
    expiryDate,
    usageLimit,
    isActive,
  } = req.body;

  if (code !== undefined) coupon.code = String(code).trim().toUpperCase();
  if (description !== undefined) coupon.description = description;
  if (discountType !== undefined) coupon.discountType = discountType;
  if (discountValue !== undefined) coupon.discountValue = Number(discountValue);
  if (minOrderAmount !== undefined) coupon.minOrderAmount = Number(minOrderAmount);
  if (maxDiscountAmount !== undefined) {
    coupon.maxDiscountAmount = maxDiscountAmount ? Number(maxDiscountAmount) : null;
  }
  if (expiryDate !== undefined) coupon.expiryDate = new Date(expiryDate);
  if (usageLimit !== undefined) coupon.usageLimit = usageLimit ? Number(usageLimit) : null;
  if (isActive !== undefined) coupon.isActive = Boolean(isActive);

  await coupon.save();

  res.json({
    success: true,
    message: 'Coupon updated successfully.',
    coupon,
  });
});

exports.deleteCoupon = asyncHandler(async (req, res) => {
  const coupon = await Coupon.findByIdAndDelete(req.params.id);
  if (!coupon) {
    return res.status(404).json({ success: false, message: 'Coupon not found.' });
  }

  res.json({
    success: true,
    message: 'Coupon deleted successfully.',
  });
});
