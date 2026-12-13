const express = require('express');
const { body } = require('express-validator');
const wishlistController = require('../controllers/wishlistController');
const { protect } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', wishlistController.getWishlist);
router.post(
  '/',
  [body('productId').notEmpty().withMessage('Product ID is required.')],
  validate,
  wishlistController.addToWishlist
);
router.delete('/:productId', wishlistController.removeFromWishlist);

module.exports = router;
