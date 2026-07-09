const express = require('express');
const router = express.Router();
const {
  getProductReviews,
  getFarmerReviews,
  addReview,
} = require('../controllers/reviewController');
const { protect, authorize } = require('../middleware/auth');

router.get('/product/:productId', getProductReviews);
router.get('/farmer/:farmerId', getFarmerReviews);

router.post('/', protect, authorize('customer', 'admin'), addReview);

module.exports = router;
