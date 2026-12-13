const express = require('express');
const { body } = require('express-validator');
const addressController = require('../controllers/addressController');
const { protect } = require('../middleware/authMiddleware');
const { validate } = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.get('/', addressController.getAddresses);

router.post(
  '/',
  [
    body('fullName').trim().notEmpty().withMessage('Recipient name is required.'),
    body('phone').trim().notEmpty().withMessage('Phone number is required.'),
    body('street').trim().notEmpty().withMessage('Street address is required.'),
    body('city').trim().notEmpty().withMessage('City is required.'),
    body('state').trim().notEmpty().withMessage('State is required.'),
    body('postalCode').trim().notEmpty().withMessage('Postal code is required.'),
  ],
  validate,
  addressController.createAddress
);

router.put('/:id', addressController.updateAddress);
router.delete('/:id', addressController.deleteAddress);

module.exports = router;
