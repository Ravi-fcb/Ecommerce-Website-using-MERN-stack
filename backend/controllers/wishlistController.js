const Wishlist = require('../models/Wishlist');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');

exports.getWishlist = asyncHandler(async (req, res) => {
  let wishlist = await Wishlist.findOne({ user: req.user._id }).populate({
    path: 'products',
    populate: { path: 'category', select: 'name slug' },
  });

  if (!wishlist) {
    wishlist = await Wishlist.create({ user: req.user._id, products: [] });
  }

  const activeProducts = (wishlist.products || []).filter((p) => p && p.isActive);

  res.json({
    success: true,
    products: activeProducts,
  });
});

exports.addToWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.body;
  const product = await Product.findById(productId);
  if (!product || !product.isActive) {
    return res.status(404).json({ success: false, message: 'Product not found.' });
  }

  let wishlist = await Wishlist.findOne({ user: req.user._id });
  if (!wishlist) {
    wishlist = new Wishlist({ user: req.user._id, products: [] });
  }

  const exists = wishlist.products.some((id) => String(id) === String(productId));
  if (!exists) {
    wishlist.products.push(productId);
    await wishlist.save();
  }

  await wishlist.populate({
    path: 'products',
    populate: { path: 'category', select: 'name slug' },
  });

  res.json({
    success: true,
    message: exists ? 'Already in your wishlist.' : 'Added to wishlist.',
    products: wishlist.products.filter((p) => p && p.isActive),
  });
});

exports.removeFromWishlist = asyncHandler(async (req, res) => {
  const { productId } = req.params;
  const wishlist = await Wishlist.findOne({ user: req.user._id });
  if (!wishlist) {
    return res.json({ success: true, products: [] });
  }

  wishlist.products = wishlist.products.filter((id) => String(id) !== String(productId));
  await wishlist.save();
  await wishlist.populate({
    path: 'products',
    populate: { path: 'category', select: 'name slug' },
  });

  res.json({
    success: true,
    message: 'Removed from wishlist.',
    products: wishlist.products.filter((p) => p && p.isActive),
  });
});
