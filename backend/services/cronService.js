const cron = require('node-cron');
const Coupon = require('../models/Coupon');
const Order = require('../models/Order');

const startCronJobs = () => {
  // Run daily at midnight to deactivate expired coupons
  cron.schedule('0 0 * * *', async () => {
    try {
      const now = new Date();
      const result = await Coupon.updateMany(
        { isActive: true, expiryDate: { $lt: now } },
        { $set: { isActive: false } }
      );
      if (result.modifiedCount > 0) {
        console.log(`[CRON] Deactivated ${result.modifiedCount} expired coupon(s).`);
      }
    } catch (err) {
      console.error('[CRON] Coupon expiry check failed:', err.message);
    }
  });

  // Run every 30 minutes to clean up abandoned pending Razorpay orders older than 2 hours
  cron.schedule('*/30 * * * *', async () => {
    try {
      const cutoff = new Date(Date.now() - 2 * 60 * 60 * 1000);
      await Order.updateMany(
        {
          paymentMethod: 'razorpay',
          paymentStatus: 'pending',
          orderStatus: 'Confirmed',
          createdAt: { $lt: cutoff },
        },
        {
          $set: {
            paymentStatus: 'failed',
            orderStatus: 'Cancelled',
            cancellationReason: 'Payment session expired',
          },
        }
      );
    } catch (err) {
      console.error('[CRON] Stale order cleanup failed:', err.message);
    }
  });
};

module.exports = { startCronJobs };
