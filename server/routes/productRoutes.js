const express = require('express');
const router = express.Router();
const {
  getProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  getSearchSuggestions,
  getSeasonalProducts,
  getProductRecommendations,
} = require('../controllers/productController');
const { protect, authorize } = require('../middleware/auth');
const { uploadImage } = require('../middleware/upload');

// Static suggestions routes MUST be placed BEFORE dynamic :id routes
router.get('/suggestions', getSearchSuggestions);
router.get('/seasonal', getSeasonalProducts);

router
  .route('/')
  .get(getProducts)
  .post(protect, authorize('farmer', 'admin'), uploadImage, createProduct);

router
  .route('/:id')
  .get(getProduct)
  .put(protect, authorize('farmer', 'admin'), uploadImage, updateProduct)
  .delete(protect, authorize('farmer', 'admin'), deleteProduct);

router.get('/:id/recommendations', getProductRecommendations);

module.exports = router;
