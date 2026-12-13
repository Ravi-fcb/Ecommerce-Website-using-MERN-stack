const express = require('express');
const { body } = require('express-validator');
const couponController = require('../controllers/couponController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validateMiddleware');

const router = express.Router();

router.get('/', couponController.getCoupons);

router.post(
  '/',
  protect,
  authorize('admin'),
  [
    body('code').trim().notEmpty().withMessage('Coupon code is required.'),
    body('discountType').isIn(['percentage', 'fixed']).withMessage('Invalid discount type.'),
    body('discountValue').isFloat({ min: 1 }).withMessage('Discount value must be positive.'),
    body('expiryDate').notEmpty().withMessage('Expiry date is required.'),
  ],
  validate,
  couponController.createCoupon
);

router.put('/:id', protect, authorize('admin'), couponController.updateCoupon);
router.delete('/:id', protect, authorize('admin'), couponController.deleteCoupon);

module.exports = router;
