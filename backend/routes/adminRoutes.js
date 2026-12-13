const express = require('express');
const adminController = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/authMiddleware');

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/dashboard', adminController.getDashboard);
router.get('/customers', adminController.getCustomers);
router.get('/customers/:id', adminController.getCustomerDetailsAdmin);
router.put('/customers/:id/status', adminController.toggleCustomerStatus);
router.get('/reports', adminController.getReports);

module.exports = router;
