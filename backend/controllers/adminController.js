const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const Category = require('../models/Category');
const asyncHandler = require('../utils/asyncHandler');

exports.getDashboard = asyncHandler(async (_req, res) => {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
  sixMonthsAgo.setDate(1);
  sixMonthsAgo.setHours(0, 0, 0, 0);

  const [
    orderStats,
    thirtyDayStats,
    awaitingFulfillment,
    totalCustomers,
    activeProducts,
    lowStockProducts,
    topSellingProducts,
    recentOrders,
    monthlyRaw,
    categoryRevenueRaw,
  ] = await Promise.all([
    Order.aggregate([
      { $match: { orderStatus: { $ne: 'Cancelled' } } },
      {
        $group: {
          _id: null,
          totalRevenue: { $sum: '$totalAmount' },
          totalOrders: { $sum: 1 },
          avgOrderValue: { $avg: '$totalAmount' },
        },
      },
    ]),
    Order.aggregate([
      {
        $match: {
          orderStatus: { $ne: 'Cancelled' },
          createdAt: { $gte: thirtyDaysAgo },
        },
      },
      {
        $group: {
          _id: null,
          grossRevenue: { $sum: '$totalAmount' },
          totalTax: { $sum: '$taxAmount' },
        },
      },
    ]),
    Order.countDocuments({ orderStatus: { $in: ['Confirmed', 'Processing'] } }),
    User.countDocuments({ role: 'customer' }),
    Product.countDocuments({ isActive: true }),
    Product.find({
      isActive: true,
      $expr: { $lte: ['$stock', '$lowStockThreshold'] },
    })
      .populate('category', 'name')
      .sort({ stock: 1 })
      .limit(8)
      .lean(),
    Product.find({ isActive: true })
      .populate('category', 'name')
      .sort({ soldCount: -1, numReviews: -1 })
      .limit(5)
      .lean(),
    Order.find()
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .limit(6)
      .lean(),
    Order.aggregate([
      {
        $match: {
          orderStatus: { $ne: 'Cancelled' },
          createdAt: { $gte: sixMonthsAgo },
        },
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' },
          },
          revenue: { $sum: '$totalAmount' },
          orders: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]),
    Order.aggregate([
      { $match: { orderStatus: { $ne: 'Cancelled' } } },
      { $unwind: '$items' },
      {
        $lookup: {
          from: 'products',
          localField: 'items.product',
          foreignField: '_id',
          as: 'productDoc',
        },
      },
      { $unwind: { path: '$productDoc', preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: 'categories',
          localField: 'productDoc.category',
          foreignField: '_id',
          as: 'categoryDoc',
        },
      },
      { $unwind: { path: '$categoryDoc', preserveNullAndEmptyArrays: true } },
      {
        $group: {
          _id: { $ifNull: ['$categoryDoc.name', 'Other'] },
          revenue: { $sum: '$items.itemTotal' },
          unitsSold: { $sum: '$items.quantity' },
        },
      },
      { $sort: { revenue: -1 } },
    ]),
  ]);

  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthlyMap = new Map(
    monthlyRaw.map((m) => [`${m._id.year}-${m._id.month}`, m.revenue])
  );

  const monthlyRevenue = [];
  const cursor = new Date(sixMonthsAgo);
  for (let i = 0; i < 6; i++) {
    const yr = cursor.getFullYear();
    const mo = cursor.getMonth() + 1;
    monthlyRevenue.push({
      month: `${monthNames[mo - 1]} ${yr}`,
      revenue: Math.round(monthlyMap.get(`${yr}-${mo}`) || 0),
    });
    cursor.setMonth(cursor.getMonth() + 1);
  }

  const allCategories = await Category.find({ isActive: true }).select('name').lean();
  const catRevMap = new Map(categoryRevenueRaw.map((c) => [c._id, c.revenue]));
  const revenueByCategory = allCategories.map((cat) => ({
    category: cat.name,
    revenue: Math.round(catRevMap.get(cat.name) || 0),
  }));
  revenueByCategory.sort((a, b) => b.revenue - a.revenue);

  const summary = orderStats[0] || { totalRevenue: 0, totalOrders: 0, avgOrderValue: 0 };
  const thirtyDay = thirtyDayStats[0] || { grossRevenue: 0, totalTax: 0 };

  res.json({
    success: true,
    dashboard: {
      summary: {
        totalRevenue: Math.round(summary.totalRevenue || 0),
        avgOrderValue: Math.round(summary.avgOrderValue || 0),
        totalOrders: summary.totalOrders || 0,
        awaitingFulfillment,
        totalCustomers,
        activeProducts,
        lowStockCount: lowStockProducts.length,
        thirtyDayGross: Math.round(thirtyDay.grossRevenue || 0),
        thirtyDayTax: Math.round(thirtyDay.totalTax || 0),
      },
      monthlyRevenue,
      revenueByCategory,
      topSellingProducts,
      lowStockProducts,
      recentOrders,
    },
  });
});

exports.getCustomers = asyncHandler(async (req, res) => {
  const { search = '', page = 1, limit = 15 } = req.query;
  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 15));
  const skip = (pageNum - 1) * limitNum;

  const filter = { role: 'customer' };
  if (search && search.trim()) {
    const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
  }

  const [customers, total] = await Promise.all([
    User.find(filter).select('-password').sort({ createdAt: -1 }).skip(skip).limit(limitNum).lean(),
    User.countDocuments(filter),
  ]);

  const customerIds = customers.map((c) => c._id);
  const orderAgg = await Order.aggregate([
    { $match: { user: { $in: customerIds }, orderStatus: { $ne: 'Cancelled' } } },
    {
      $group: {
        _id: '$user',
        orderCount: { $sum: 1 },
        totalSpent: { $sum: '$totalAmount' },
        lastOrderDate: { $max: '$createdAt' },
      },
    },
  ]);

  const statsMap = new Map(orderAgg.map((o) => [String(o._id), o]));
  const enriched = customers.map((c) => {
    const st = statsMap.get(String(c._id));
    return {
      ...c,
      orderCount: st?.orderCount || 0,
      totalSpent: Math.round(st?.totalSpent || 0),
      lastOrderDate: st?.lastOrderDate || null,
    };
  });

  res.json({
    success: true,
    customers: enriched,
    pagination: { total, page: pageNum, pages: Math.ceil(total / limitNum), limit: limitNum },
  });
});

exports.getCustomerDetailsAdmin = asyncHandler(async (req, res) => {
  const customer = await User.findById(req.params.id).select('-password').lean();
  if (!customer) {
    return res.status(404).json({ success: false, message: 'Customer not found.' });
  }

  const orders = await Order.find({ user: customer._id }).sort({ createdAt: -1 }).lean();

  res.json({
    success: true,
    customer,
    orders,
  });
});

exports.toggleCustomerStatus = asyncHandler(async (req, res) => {
  const customer = await User.findById(req.params.id).select('-password');
  if (!customer) {
    return res.status(404).json({ success: false, message: 'User not found.' });
  }
  if (customer.role === 'admin') {
    return res.status(400).json({ success: false, message: 'Cannot disable an admin account.' });
  }

  customer.isActive = req.body.isActive !== undefined ? Boolean(req.body.isActive) : !customer.isActive;
  await customer.save();

  res.json({
    success: true,
    message: `Account ${customer.isActive ? 'enabled' : 'disabled'} successfully.`,
    customer,
  });
});

exports.getReports = asyncHandler(async (_req, res) => {
  const [inventorySummary, orderStatusBreakdown] = await Promise.all([
    Product.aggregate([
      {
        $group: {
          _id: null,
          totalSkus: { $sum: 1 },
          totalUnitsInStock: { $sum: '$stock' },
          totalInventoryValue: { $sum: { $multiply: ['$price', '$stock'] } },
          outOfStockCount: { $sum: { $cond: [{ $lte: ['$stock', 0] }, 1, 0] } },
        },
      },
    ]),
    Order.aggregate([
      {
        $group: {
          _id: '$orderStatus',
          count: { $sum: 1 },
          revenue: { $sum: '$totalAmount' },
        },
      },
    ]),
  ]);

  res.json({
    success: true,
    reports: {
      inventory: inventorySummary[0] || {
        totalSkus: 0,
        totalUnitsInStock: 0,
        totalInventoryValue: 0,
        outOfStockCount: 0,
      },
      orderStatusBreakdown,
    },
  });
});
