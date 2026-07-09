const express = require('express');
const router = express.Router();
const { verifyPayment, getPaymentHistory } = require('../controllers/paymentController');
const { protect } = require('../middleware/auth');

router.use(protect);

router.post('/verify', verifyPayment);
router.get('/history', getPaymentHistory);

module.exports = router;
