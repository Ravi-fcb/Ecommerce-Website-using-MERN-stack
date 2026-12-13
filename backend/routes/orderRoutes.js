const express = require('express');
const { body } = require('express-validator');
const orderController = require('../controllers/orderController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.post('/', orderController.createOrder);
router.get('/my-orders', orderController.getMyOrders);
router.get('/admin/all', authorize('admin'), orderController.getAllOrdersAdmin);
router.get('/:id', orderController.getOrderById);
router.put('/:id/cancel', orderController.cancelMyOrder);

router.put(
  '/:id/status',
  authorize('admin'),
  [
    body('status')
      .isIn(['Confirmed', 'Processing', 'Shipped', 'Delivered', 'Cancelled'])
      .withMessage('Invalid order status.'),
  ],
  validate,
  orderController.updateOrderStatus
);

module.exports = router;
