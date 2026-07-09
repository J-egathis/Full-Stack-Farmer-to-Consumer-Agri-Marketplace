const express = require('express');
const router = express.Router();
const { getCategories, createCategory } = require('../controllers/categoryController');
const { protect, authorize } = require('../middleware/auth');
const { uploadImage } = require('../middleware/upload');

router
  .route('/')
  .get(getCategories)
  .post(protect, authorize('admin'), uploadImage, createCategory);

module.exports = router;
