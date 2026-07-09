const express = require('express');
const router = express.Router();
const {
  getFarmers,
  getFarmer,
  updateFarmerProfile,
} = require('../controllers/farmerController');
const { protect, authorize } = require('../middleware/auth');
const { uploadImage } = require('../middleware/upload');

router.get('/', getFarmers);
router.get('/:id', getFarmer);

router.put('/profile', protect, authorize('farmer', 'admin'), uploadImage, updateFarmerProfile);

module.exports = router;
