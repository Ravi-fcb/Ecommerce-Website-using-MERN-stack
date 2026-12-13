const express = require('express');
const { body } = require('express-validator');
const cartController = require('../controllers/cartController');
const { protect } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', cartController.getCart);

router.post(
  '/',
  [
    body('productId').notEmpty().withMessage('Product ID is required.'),
    body('quantity').optional().isInt({ min: 1 }).withMessage('Quantity must be at least 1.'),
  ],
  validate,
  cartController.addToCart
);

router.post('/coupon', cartController.applyCouponToCart);

router.put(
  '/:itemId',
  [body('quantity').isInt({ min: 0 }).withMessage('Valid quantity is required.')],
  validate,
  cartController.updateCartItem
);

router.delete('/:itemId', cartController.removeCartItem);

module.exports = router;
