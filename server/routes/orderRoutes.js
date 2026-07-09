const express = require('express');
const router = express.Router();
const {
  createOrder,
  getMyOrders,
  getFarmerOrders,
  getOrderDetails,
  updateOrderStatus,
  getAllOrders,
} = require('../controllers/orderController');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

router.post('/', createOrder);
router.get('/my-orders', getMyOrders);
router.get('/farmer-orders', authorize('farmer', 'admin'), getFarmerOrders);
router.get('/all', authorize('admin'), getAllOrders);

router
  .route('/:id')
  .get(getOrderDetails);

router.put('/:id/status', authorize('farmer', 'admin'), updateOrderStatus);

module.exports = router;
