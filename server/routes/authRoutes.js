const express = require('express');
const router = express.Router();
const {
  registerCustomer,
  registerFarmer,
  verifyOtp,
  login,
  forgotPassword,
  resetPassword,
  getMe,
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');
const { uploadImage } = require('../middleware/upload');

router.post('/register-customer', registerCustomer);
router.post('/register-farmer', uploadImage, registerFarmer); // Supports uploading organic certificate
router.post('/verify-otp', verifyOtp);
router.post('/login', login);
router.post('/forgot-password', forgotPassword);
router.put('/reset-password/:resettoken', resetPassword);
router.get('/me', protect, getMe);

module.exports = router;
