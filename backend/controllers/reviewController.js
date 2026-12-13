const Review = require('../models/Review');
const Order = require('../models/Order');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');

exports.getProductReviews = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const reviews = await Review.find({ product: productId, isApproved: true })
    .populate('user', 'name avatar')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, reviews });
});

exports.createReview = asyncHandler(async (req, res) => {
  const { productId, rating, title = '', comment } = req.body;

  const product = await Product.findById(productId);
  if (!product) {
    return res.status(404).json({ success: false, message: 'Product not found.' });
  }

  const existing = await Review.findOne({ product: productId, user: req.user._id });
  if (existing) {
    return res.status(409).json({
      success: false,
      message: 'You have already reviewed this product.',
    });
  }

  const purchasedOrder = await Order.findOne({
    user: req.user._id,
    'items.product': productId,
    orderStatus: { $ne: 'Cancelled' },
  });

  if (!purchasedOrder && req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Only customers who purchased this product can leave a review.',
    });
  }

  const review = await Review.create({
    user: req.user._id,
    product: productId,
    rating: Number(rating),
    title,
    comment,
    isVerifiedPurchase: Boolean(purchasedOrder),
    isApproved: true,
  });

  const populated = await review.populate('user', 'name avatar');

  res.status(201).json({
    success: true,
    message: 'Thank you for your review!',
    review: populated,
  });
});

exports.getAllReviewsAdmin = asyncHandler(async (_req, res) => {
  const reviews = await Review.find()
    .populate('user', 'name email')
    .populate('product', 'name sku images')
    .sort({ createdAt: -1 })
    .lean();

  res.json({ success: true, reviews });
});

exports.moderateReviewAdmin = asyncHandler(async (req, res) => {
  const { isApproved } = req.body;
  const review = await Review.findById(req.params.id);
  if (!review) {
    return res.status(404).json({ success: false, message: 'Review not found.' });
  }

  review.isApproved = Boolean(isApproved);
  await review.save();
  await Review.calcAverageRatings(review.product);

  res.json({
    success: true,
    message: `Review ${review.isApproved ? 'approved' : 'hidden'}.`,
    review,
  });
});

exports.deleteReviewAdmin = asyncHandler(async (req, res) => {
  const review = await Review.findByIdAndDelete(req.params.id);
  if (!review) {
    return res.status(404).json({ success: false, message: 'Review not found.' });
  }

  res.json({
    success: true,
    message: 'Review deleted successfully.',
  });
});
