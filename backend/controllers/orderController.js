const crypto = require('crypto');
const Order = require('../models/Order');
const Cart = require('../models/Cart');
const Product = require('../models/Product');
const Address = require('../models/Address');
const Coupon = require('../models/Coupon');
const Payment = require('../models/Payment');
const asyncHandler = require('../utils/asyncHandler');
const { calculateOrderTotals } = require('../services/pricingService');
const { runWithTransaction } = require('../utils/dbTransaction');

const generateOrderNumber = () => {
  const now = new Date();
  const datePart = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
    now.getDate()
  ).padStart(2, '0')}`;
  const randomPart = crypto.randomInt(100000, 999999);
  return `ORD-${datePart}-${randomPart}`;
};

const resolveShippingAddress = async (userId, addressId, rawAddress) => {
  if (addressId) {
    const addr = await Address.findOne({ _id: addressId, user: userId }).lean();
    if (!addr) return null;
    return {
      fullName: addr.fullName,
      phone: addr.phone,
      street: addr.street,
      apartment: addr.apartment || '',
      city: addr.city,
      state: addr.state,
      postalCode: addr.postalCode,
      country: addr.country || 'India',
    };
  }
  if (rawAddress && rawAddress.fullName && rawAddress.street && rawAddress.city) {
    return {
      fullName: rawAddress.fullName,
      phone: rawAddress.phone,
      street: rawAddress.street,
      apartment: rawAddress.apartment || '',
      city: rawAddress.city,
      state: rawAddress.state,
      postalCode: rawAddress.postalCode,
      country: rawAddress.country || 'India',
    };
  }
  return null;
};

exports.createOrder = asyncHandler(async (req, res) => {
  const { addressId, shippingAddress: rawAddress, paymentMethod = 'cod', couponCode = '' } = req.body;

  if (!['cod', 'razorpay'].includes(paymentMethod)) {
    return res.status(400).json({ success: false, message: 'Invalid payment method.' });
  }

  const shippingAddress = await resolveShippingAddress(req.user._id, addressId, rawAddress);
  if (!shippingAddress) {
    return res.status(400).json({ success: false, message: 'Valid shipping address is required.' });
  }

  const cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
  if (!cart || cart.items.length === 0) {
    return res.status(400).json({ success: false, message: 'Your shopping cart is empty.' });
  }

  const orderItems = [];
  for (const item of cart.items) {
    const product = item.product;
    if (!product || !product.isActive) {
      return res.status(400).json({
        success: false,
        message: 'One or more products in your cart are no longer available.',
      });
    }
    if (product.stock < item.quantity) {
      return res.status(400).json({
        success: false,
        message: `Insufficient stock for "${product.name}". Only ${product.stock} left.`,
      });
    }
    orderItems.push({
      product: product._id,
      name: product.name,
      sku: product.sku,
      image: product.images?.[0]?.url || '',
      price: product.price,
      quantity: item.quantity,
      itemTotal: product.price * item.quantity,
    });
  }

  const activeCoupon = couponCode || cart.couponCode || '';
  const pricing = await calculateOrderTotals(orderItems, activeCoupon);
  if (pricing.couponError) {
    return res.status(400).json({ success: false, message: pricing.couponError });
  }

  const createdOrder = await runWithTransaction(async (session) => {
    const opts = session ? { session } : {};

    // Decrement stock atomically with guard
    for (const item of orderItems) {
      const updated = await Product.findOneAndUpdate(
        { _id: item.product, stock: { $gte: item.quantity }, isActive: true },
        { $inc: { stock: -item.quantity, soldCount: item.quantity } },
        { new: true, ...opts }
      );
      if (!updated) {
        const err = new Error(`Insufficient stock for ${item.name}`);
        err.statusCode = 400;
        throw err;
      }
    }

    if (pricing.coupon) {
      await Coupon.findByIdAndUpdate(
        pricing.coupon._id,
        { $inc: { usedCount: 1 } },
        opts
      );
    }

    const [order] = await Order.create(
      [
        {
          orderNumber: generateOrderNumber(),
          user: req.user._id,
          items: orderItems,
          shippingAddress,
          paymentMethod,
          paymentStatus: 'pending',
          orderStatus: 'Confirmed',
          subtotal: pricing.subtotal,
          taxAmount: pricing.taxAmount,
          shippingCost: pricing.shippingCost,
          discountAmount: pricing.discountAmount,
          couponCode: pricing.couponCode,
          totalAmount: pricing.totalAmount,
          statusHistory: [
            {
              status: 'Confirmed',
              note:
                paymentMethod === 'cod'
                  ? 'Order placed with Cash on Delivery'
                  : 'Order initialized',
            },
          ],
        },
      ],
      opts
    );

    if (paymentMethod === 'cod') {
      await Payment.create(
        [
          {
            order: order._id,
            user: req.user._id,
            gateway: 'cod',
            amount: pricing.totalAmount,
            currency: 'INR',
            status: 'created',
          },
        ],
        opts
      );

      cart.items = [];
      cart.couponCode = '';
      await cart.save(opts);
    }

    return order;
  });

  res.status(201).json({
    success: true,
    message: 'Order placed successfully.',
    order: createdOrder,
  });
});

exports.getMyOrders = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 10));
  const skip = (page - 1) * limit;

  const filter = { user: req.user._id };
  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Order.countDocuments(filter),
  ]);

  res.json({
    success: true,
    orders,
    pagination: { total, page, pages: Math.ceil(total / limit), limit },
  });
});

exports.getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate('user', 'name email phone')
    .lean();

  if (!order) {
    return res.status(404).json({ success: false, message: 'Order not found.' });
  }

  if (
    String(order.user?._id || order.user) !== String(req.user._id) &&
    req.user.role !== 'admin'
  ) {
    return res.status(403).json({
      success: false,
      message: 'You are not authorized to view this order.',
    });
  }

  const payment = await Payment.findOne({ order: order._id }).lean();

  res.json({
    success: true,
    order,
    payment,
  });
});

exports.cancelMyOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) {
    return res.status(404).json({ success: false, message: 'Order not found.' });
  }

  if (String(order.user) !== String(req.user._id) && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Not authorized.' });
  }

  if (['Shipped', 'Delivered', 'Cancelled'].includes(order.orderStatus)) {
    return res.status(400).json({
      success: false,
      message: `Cannot cancel an order that is already ${order.orderStatus}.`,
    });
  }

  await runWithTransaction(async (session) => {
    const opts = session ? { session } : {};
    for (const item of order.items) {
      await Product.findByIdAndUpdate(
        item.product,
        { $inc: { stock: item.quantity, soldCount: -item.quantity } },
        opts
      );
    }

    order.orderStatus = 'Cancelled';
    order.cancellationReason = req.body.reason || 'Cancelled by customer';
    if (order.paymentStatus === 'paid') {
      order.refundStatus = 'initiated';
    }
    order.statusHistory.push({
      status: 'Cancelled',
      note: order.cancellationReason,
    });
    await order.save(opts);
  });

  res.json({
    success: true,
    message: 'Order cancelled and inventory restored.',
    order,
  });
});

exports.getAllOrdersAdmin = asyncHandler(async (req, res) => {
  const { search = '', status = '', page = 1, limit = 15 } = req.query;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 15));
  const skip = (pageNum - 1) * limitNum;

  const filter = {};
  if (status && status !== 'all') {
    filter.orderStatus = status;
  }
  if (search && search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ orderNumber: regex }, { 'shippingAddress.fullName': regex }];
  }

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .populate('user', 'name email phone')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Order.countDocuments(filter),
  ]);

  res.json({
    success: true,
    orders,
    pagination: { total, page: pageNum, pages: Math.ceil(total / limitNum), limit: limitNum },
  });
});

exports.updateOrderStatus = asyncHandler(async (req, res) => {
  const { status, note = '' } = req.body;
  const allowed = ['Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'];
  if (!allowed.includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid order status.' });
  }

  const order = await Order.findById(req.params.id);
  if (!order) {
    return res.status(404).json({ success: false, message: 'Order not found.' });
  }

  const previousStatus = order.orderStatus;
  if (previousStatus === 'Cancelled' && status !== 'Cancelled') {
    return res.status(400).json({
      success: false,
      message: 'Cancelled orders cannot be reopened.',
    });
  }

  await runWithTransaction(async (session) => {
    const opts = session ? { session } : {};

    // Restore stock if transitioning to Cancelled
    if (status === 'Cancelled' && previousStatus !== 'Cancelled') {
      for (const item of order.items) {
        await Product.findByIdAndUpdate(
          item.product,
          { $inc: { stock: item.quantity, soldCount: -item.quantity } },
          opts
        );
      }
      if (order.paymentStatus === 'paid') {
        order.refundStatus = 'initiated';
      }
    }

    if (status === 'Delivered' && order.paymentMethod === 'cod') {
      order.paymentStatus = 'paid';
      await Payment.findOneAndUpdate(
        { order: order._id },
        { status: 'captured' },
        opts
      );
    }

    order.orderStatus = status;
    order.statusHistory.push({
      status,
      note: note || `Status updated to ${status} by admin`,
    });
    await order.save(opts);
  });

  const populated = await order.populate('user', 'name email phone');

  res.json({
    success: true,
    message: `Order status updated to ${status}.`,
    order: populated,
  });
});
