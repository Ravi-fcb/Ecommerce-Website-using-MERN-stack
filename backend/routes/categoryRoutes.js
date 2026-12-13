const express = require('express');
const { body } = require('express-validator');
const categoryController = require('../controllers/categoryController');
const { protect, authorize } = require('../middleware/authMiddleware');
const upload = require('../middleware/uploadMiddleware');
const { validate } = require('../middleware/validateMiddleware');

const router = express.Router();

router.get('/', categoryController.getCategories);

router.post(
  '/',
  protect,
  authorize('admin'),
  upload.single('image'),
  [body('name').trim().notEmpty().withMessage('Category name is required.')],
  validate,
  categoryController.createCategory
);

router.put(
  '/:id',
  protect,
  authorize('admin'),
  upload.single('image'),
  categoryController.updateCategory
);

router.delete('/:id', protect, authorize('admin'), categoryController.deleteCategory);

module.exports = router;
