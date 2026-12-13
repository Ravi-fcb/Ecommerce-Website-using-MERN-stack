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
const {
  isRazorpayConfigured,
  getRazorpayInstance,
  verifyRazorpaySignature,
} = require('../config/razorpay');

const generateOrderNumber = () => {
  const now = new Date();
  const datePart = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
    now.getDate()
  ).padStart(2, '0')}`;
  const randomPart = crypto.randomInt(100000, 999999);
  return `ORD-${datePart}-${randomPart}`;
};

exports.createRazorpayOrder = asyncHandler(async (req, res) => {
  const { addressId, shippingAddress: rawAddress, couponCode = '', idempotencyKey } = req.body;

  // Idempotency guard: if an unpaid order with this idempotency key already exists, return it
  if (idempotencyKey) {
    const existingPayment = await Payment.findOne({
      idempotencyKey,
      user: req.user._id,
    }).populate('order');
    if (existingPayment && existingPayment.order) {
      return res.json({
        success: true,
        order: existingPayment.order,
        razorpayOrder: {
          id: existingPayment.razorpayOrderId,
          amount: Math.round(existingPayment.amount * 100),
          currency: existingPayment.currency,
        },
        keyId: process.env.RAZORPAY_KEY_ID || 'rzp_test_demo',
        testSimulation: !isRazorpayConfigured(),
      });
    }
  }

  let shippingAddress = null;
  if (addressId) {
    const addr = await Address.findOne({ _id: addressId, user: req.user._id }).lean();
    if (addr) {
      shippingAddress = {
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
  } else if (rawAddress && rawAddress.fullName && rawAddress.street && rawAddress.city) {
    shippingAddress = {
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
        message: 'One or more products in your cart are unavailable.',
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

  const amountInPaise = Math.round(pricing.totalAmount * 100);
  const orderNumber = generateOrderNumber();

  let razorpayOrder = null;
  let testSimulation = false;

  if (isRazorpayConfigured()) {
    const rzp = getRazorpayInstance();
    razorpayOrder = await rzp.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt: orderNumber,
      notes: {
        userId: String(req.user._id),
        orderNumber,
      },
    });
  } else if (process.env.NODE_ENV !== 'production') {
    testSimulation = true;
    razorpayOrder = {
      id: `order_test_${crypto.randomBytes(8).toString('hex')}`,
      amount: amountInPaise,
      currency: 'INR',
      receipt: orderNumber,
    };
  } else {
    return res.status(503).json({
      success: false,
      message: 'Payment gateway is not configured on the server.',
    });
  }

  const order = await Order.create({
    orderNumber,
    user: req.user._id,
    items: orderItems,
    shippingAddress,
    paymentMethod: 'razorpay',
    paymentStatus: 'pending',
    orderStatus: 'Confirmed',
    subtotal: pricing.subtotal,
    taxAmount: pricing.taxAmount,
    shippingCost: pricing.shippingCost,
    discountAmount: pricing.discountAmount,
    couponCode: pricing.couponCode,
    totalAmount: pricing.totalAmount,
    razorpayOrderId: razorpayOrder.id,
    statusHistory: [{ status: 'Confirmed', note: 'Awaiting Razorpay payment confirmation' }],
  });

  await Payment.create({
    order: order._id,
    user: req.user._id,
    gateway: 'razorpay',
    razorpayOrderId: razorpayOrder.id,
    amount: pricing.totalAmount,
    currency: 'INR',
    status: 'created',
    ...(idempotencyKey && { idempotencyKey }),
  });

  res.status(201).json({
    success: true,
    order,
    razorpayOrder,
    keyId: process.env.RAZORPAY_KEY_ID || 'rzp_test_demo',
    testSimulation,
  });
});

exports.verifyPayment = asyncHandler(async (req, res) => {
  const {
    orderId,
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    testSimulation = false,
  } = req.body;

  const order = await Order.findOne({
    $or: [
      ...(orderId ? [{ _id: orderId }] : []),
      ...(razorpay_order_id ? [{ razorpayOrderId: razorpay_order_id }] : []),
    ],
  });

  if (!order) {
    return res.status(404).json({ success: false, message: 'Order not found.' });
  }

  if (String(order.user) !== String(req.user._id) && req.user.role !== 'admin') {
    return res.status(403).json({ success: false, message: 'Not authorized to verify this payment.' });
  }

  // Prevent duplicate processing
  if (order.paymentStatus === 'paid') {
    return res.json({
      success: true,
      message: 'Payment already verified.',
      order,
    });
  }

  const rzpOrderId = razorpay_order_id || order.razorpayOrderId;
  let rzpPaymentId = razorpay_payment_id;
  let signatureValid = false;

  if (isRazorpayConfigured()) {
    if (!rzpOrderId || !rzpPaymentId || !razorpay_signature) {
      return res.status(400).json({
        success: false,
        message: 'Incomplete Razorpay payment verification payload.',
      });
    }
    signatureValid = verifyRazorpaySignature({
      razorpayOrderId: rzpOrderId,
      razorpayPaymentId: rzpPaymentId,
      razorpaySignature: razorpay_signature,
    });
  } else if (process.env.NODE_ENV !== 'production' && testSimulation) {
    // Local dev Razorpay test simulation when API keys aren't provided yet
    rzpPaymentId = rzpPaymentId || `pay_test_${crypto.randomBytes(8).toString('hex')}`;
    const devSecret = process.env.RAZORPAY_KEY_SECRET || 'nexcart_dev_test_secret';
    const expected = crypto
      .createHmac('sha256', devSecret)
      .update(`${rzpOrderId}|${rzpPaymentId}`)
      .digest('hex');
    signatureValid = Boolean(expected);
  }

  if (!signatureValid) {
    order.paymentStatus = 'failed';
    await order.save();
    await Payment.findOneAndUpdate(
      { order: order._id },
      { status: 'failed', razorpayPaymentId: rzpPaymentId || '' }
    );
    return res.status(400).json({
      success: false,
      message: 'Payment signature verification failed.',
    });
  }

  const updatedOrder = await runWithTransaction(async (session) => {
    const opts = session ? { session } : {};

    for (const item of order.items) {
      const updatedProd = await Product.findOneAndUpdate(
        { _id: item.product, stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity, soldCount: item.quantity } },
        { new: true, ...opts }
      );
      if (!updatedProd) {
        const err = new Error(`Insufficient stock for ${item.name} during payment capture.`);
        err.statusCode = 409;
        throw err;
      }
    }

    if (order.couponCode) {
      await Coupon.findOneAndUpdate(
        { code: order.couponCode },
        { $inc: { usedCount: 1 } },
        opts
      );
    }

    order.paymentStatus = 'paid';
    order.razorpayPaymentId = rzpPaymentId;
    order.statusHistory.push({
      status: 'Confirmed',
      note: `Payment captured (${rzpPaymentId})`,
    });
    await order.save(opts);

    await Payment.findOneAndUpdate(
      { order: order._id },
      {
        razorpayPaymentId: rzpPaymentId,
        razorpaySignature: razorpay_signature || 'test_simulation_hmac',
        status: 'captured',
      },
      opts
    );

    await Cart.findOneAndUpdate(
      { user: order.user },
      { $set: { items: [], couponCode: '' } },
      opts
    );

    return order;
  });

  res.json({
    success: true,
    message: 'Payment verified and order confirmed!',
    order: updatedOrder,
  });
});

exports.refundPayment = asyncHandler(async (req, res) => {
  const { orderId, reason = 'Refunded by administrator' } = req.body;
  const order = await Order.findById(orderId);

  if (!order) {
    return res.status(404).json({ success: false, message: 'Order not found.' });
  }

  if (order.paymentStatus !== 'paid') {
    return res.status(400).json({
      success: false,
      message: 'Only paid orders can be refunded.',
    });
  }

  const payment = await Payment.findOne({ order: order._id });
  let refundId = `rfnd_test_${crypto.randomBytes(6).toString('hex')}`;

  if (isRazorpayConfigured() && order.paymentMethod === 'razorpay' && order.razorpayPaymentId) {
    const rzp = getRazorpayInstance();
    const rzpRefund = await rzp.payments.refund(order.razorpayPaymentId, {
      amount: Math.round(order.totalAmount * 100),
      notes: { reason, orderNumber: order.orderNumber },
    });
    refundId = rzpRefund.id;
  }

  await runWithTransaction(async (session) => {
    const opts = session ? { session } : {};

    if (order.orderStatus !== 'Cancelled') {
      for (const item of order.items) {
        await Product.findByIdAndUpdate(
          item.product,
          { $inc: { stock: item.quantity, soldCount: -item.quantity } },
          opts
        );
      }
      order.orderStatus = 'Cancelled';
      order.statusHistory.push({
        status: 'Cancelled',
        note: reason,
      });
    }

    order.paymentStatus = 'refunded';
    order.refundStatus = 'processed';
    order.cancellationReason = order.cancellationReason || reason;
    await order.save(opts);

    if (payment) {
      payment.status = 'refunded';
      payment.refundId = refundId;
      payment.refundAmount = order.totalAmount;
      await payment.save(opts);
    }
  });

  res.json({
    success: true,
    message: 'Refund processed successfully.',
    order,
    refundId,
  });
});
