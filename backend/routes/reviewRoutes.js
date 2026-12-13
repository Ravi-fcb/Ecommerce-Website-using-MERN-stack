const express = require('express');
const { body } = require('express-validator');
const reviewController = require('../controllers/reviewController');
const { protect, authorize } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validateMiddleware');

const router = express.Router();

router.get('/admin/all', protect, authorize('admin'), reviewController.getAllReviewsAdmin);
router.put('/:id/moderate', protect, authorize('admin'), reviewController.moderateReviewAdmin);
router.delete('/:id', protect, authorize('admin'), reviewController.deleteReviewAdmin);

router.get('/:productId', reviewController.getProductReviews);
router.post(
  '/',
  protect,
  [
    body('productId').notEmpty().withMessage('Product ID is required.'),
    body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5.'),
    body('comment').trim().notEmpty().withMessage('Review comment is required.'),
  ],
  validate,
  reviewController.createReview
);

module.exports = router;
