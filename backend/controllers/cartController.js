const Cart = require('../models/Cart');
const Product = require('../models/Product');
const asyncHandler = require('../utils/asyncHandler');
const { calculateOrderTotals } = require('../services/pricingService');

const buildCartResponse = async (cart) => {
  const notices = [];
  let changed = false;
  const validItems = [];

  for (const item of cart.items) {
    const product = item.product;
    if (!product || !product.isActive) {
      notices.push('An unavailable product was removed from your cart.');
      changed = true;
      continue;
    }
    if (product.stock <= 0) {
      notices.push(`"${product.name}" is out of stock and was removed from your cart.`);
      changed = true;
      continue;
    }
    let qty = item.quantity;
    if (qty > product.stock) {
      qty = product.stock;
      item.quantity = qty;
      notices.push(`Quantity for "${product.name}" was adjusted to available stock (${product.stock}).`);
      changed = true;
    }
    validItems.push({
      _id: item._id,
      product: {
        _id: product._id,
        name: product.name,
        slug: product.slug,
        sku: product.sku,
        brand: product.brand,
        price: product.price,
        originalPrice: product.originalPrice,
        stock: product.stock,
        images: product.images,
      },
      quantity: qty,
      price: product.price,
      itemTotal: product.price * qty,
    });
  }

  if (changed) {
    cart.items = cart.items.filter((i) =>
      validItems.some((v) => String(v._id) === String(i._id))
    );
    await cart.save();
  }

  const pricing = await calculateOrderTotals(validItems, cart.couponCode);
  if (pricing.couponError && cart.couponCode) {
    notices.push(pricing.couponError);
    cart.couponCode = '';
    await cart.save();
  }

  return {
    items: validItems,
    itemCount: validItems.reduce((sum, i) => sum + i.quantity, 0),
    subtotal: pricing.subtotal,
    discountAmount: pricing.discountAmount,
    taxAmount: pricing.taxAmount,
    shippingCost: pricing.shippingCost,
    totalAmount: pricing.totalAmount,
    couponCode: pricing.couponCode,
    notices,
  };
};

const getOrCreateCart = async (userId) => {
  let cart = await Cart.findOne({ user: userId }).populate('items.product');
  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  }
  return cart;
};

exports.getCart = asyncHandler(async (req, res) => {
  const cart = await getOrCreateCart(req.user._id);
  const data = await buildCartResponse(cart);
  res.json({ success: true, cart: data });
});

exports.addToCart = asyncHandler(async (req, res) => {
  const { productId, quantity = 1 } = req.body;
  const qtyToAdd = Math.max(1, parseInt(quantity, 10) || 1);

  const product = await Product.findById(productId);
  if (!product || !product.isActive) {
    return res.status(404).json({ success: false, message: 'Product not found or unavailable.' });
  }
  if (product.stock <= 0) {
    return res.status(400).json({ success: false, message: 'Product is currently out of stock.' });
  }

  let cart = await Cart.findOne({ user: req.user._id });
  if (!cart) {
    cart = new Cart({ user: req.user._id, items: [] });
  }

  const existingItem = cart.items.find((i) => String(i.product) === String(productId));
  const desiredQty = (existingItem ? existingItem.quantity : 0) + qtyToAdd;

  if (desiredQty > product.stock) {
    return res.status(400).json({
      success: false,
      message: `Only ${product.stock} unit(s) available in stock.`,
    });
  }

  if (existingItem) {
    existingItem.quantity = desiredQty;
  } else {
    cart.items.push({ product: product._id, quantity: qtyToAdd });
  }

  await cart.save();
  await cart.populate('items.product');
  const data = await buildCartResponse(cart);

  res.json({
    success: true,
    message: `${product.name} added to cart.`,
    cart: data,
  });
});

exports.updateCartItem = asyncHandler(async (req, res) => {
  const { itemId } = req.params;
  const { quantity } = req.body;
  const qty = parseInt(quantity, 10);

  if (isNaN(qty) || qty < 0) {
    return res.status(400).json({ success: false, message: 'Valid quantity is required.' });
  }

  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) {
    return res.status(404).json({ success: false, message: 'Cart not found.' });
  }

  const item = cart.items.find(
    (i) => String(i._id) === itemId || String(i.product) === itemId
  );
  if (!item) {
    return res.status(404).json({ success: false, message: 'Item not found in cart.' });
  }

  if (qty === 0) {
    cart.items = cart.items.filter((i) => String(i._id) !== String(item._id));
  } else {
    const product = await Product.findById(item.product);
    if (!product || !product.isActive) {
      return res.status(400).json({ success: false, message: 'Product is no longer available.' });
    }
    if (qty > product.stock) {
      return res.status(400).json({
        success: false,
        message: `Only ${product.stock} unit(s) available in stock.`,
      });
    }
    item.quantity = qty;
  }

  await cart.save();
  await cart.populate('items.product');
  const data = await buildCartResponse(cart);

  res.json({
    success: true,
    message: 'Cart updated.',
    cart: data,
  });
});

exports.removeCartItem = asyncHandler(async (req, res) => {
  const { itemId } = req.params;
  const cart = await Cart.findOne({ user: req.user._id });
  if (!cart) {
    return res.status(404).json({ success: false, message: 'Cart not found.' });
  }

  cart.items = cart.items.filter(
    (i) => String(i._id) !== itemId && String(i.product) !== itemId
  );

  await cart.save();
  await cart.populate('items.product');
  const data = await buildCartResponse(cart);

  res.json({
    success: true,
    message: 'Item removed from cart.',
    cart: data,
  });
});

exports.applyCouponToCart = asyncHandler(async (req, res) => {
  const { code } = req.body;
  const cart = await getOrCreateCart(req.user._id);
  const current = await buildCartResponse(cart);

  if (!code || !code.trim()) {
    cart.couponCode = '';
    await cart.save();
    const updated = await buildCartResponse(cart);
    return res.json({ success: true, message: 'Coupon removed.', cart: updated });
  }

  const pricing = await calculateOrderTotals(current.items, code);
  if (pricing.couponError) {
    return res.status(400).json({ success: false, message: pricing.couponError });
  }

  cart.couponCode = pricing.couponCode;
  await cart.save();
  const updated = await buildCartResponse(cart);

  res.json({
    success: true,
    message: `Coupon ${pricing.couponCode} applied! You saved ₹${pricing.discountAmount.toLocaleString('en-IN')}.`,
    cart: updated,
  });
});
