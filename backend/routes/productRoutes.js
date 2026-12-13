const express = require('express');
const { body } = require('express-validator');
const productController = require('../controllers/productController');
const { protect, authorize } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');
const { validate } = require('../middleware/validateMiddleware');

const router = express.Router();

router.get('/', productController.getProducts);
router.get('/:id', productController.getProductById);

router.post(
  '/',
  protect,
  authorize('admin'),
  upload.array('images', 6),
  [
    body('name').trim().notEmpty().withMessage('Product name is required.'),
    body('sku').trim().notEmpty().withMessage('SKU is required.'),
    body('brand').trim().notEmpty().withMessage('Brand is required.'),
    body('category').notEmpty().withMessage('Category is required.'),
    body('description').trim().notEmpty().withMessage('Description is required.'),
    body('price').isFloat({ min: 0 }).withMessage('Valid selling price is required.'),
  ],
  validate,
  productController.createProduct
);

router.put(
  '/:id',
  protect,
  authorize('admin'),
  upload.array('images', 6),
  productController.updateProduct
);

router.delete('/:id', protect, authorize('admin'), productController.deleteProduct);

module.exports = router;
