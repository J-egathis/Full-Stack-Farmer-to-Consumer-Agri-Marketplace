const crypto = require('crypto');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const Product = require('../models/Product');
const Cart = require('../models/Cart');
const Notification = require('../models/Notification');
const Farmer = require('../models/Farmer');

// @desc    Verify Razorpay payment signature
// @route   POST /api/payments/verify
// @access  Private
exports.verifyPayment = async (req, res) => {
  try {
    const {
      orderId, // our DB Order ID (Mongoose ObjectId)
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
      isMock,
    } = req.body;

    const order = await Order.findById(orderId);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    let isVerified = false;

    // Check if mock transaction
    const isMockMode = isMock || process.env.RAZORPAY_KEY_ID === 'rzp_test_your_key_id' || !process.env.RAZORPAY_KEY_SECRET;

    if (isMockMode) {
      console.log('Simulating successful payment verification for mock payment ID:', razorpayPaymentId);
      isVerified = true;
    } else {
      // Real signature verification
      const body = razorpayOrderId + '|' + razorpayPaymentId;
      const expectedSignature = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(body.toString())
        .digest('hex');

      isVerified = expectedSignature === razorpaySignature;
    }

    if (isVerified) {
      // 1. Update Order Status
      order.paymentStatus = 'paid';
      order.paymentId = razorpayPaymentId || `pay_mock_${Date.now()}`;
      await order.save();

      // 2. Save Payment Log
      await Payment.create({
        orderId: order._id,
        razorpayOrderId: razorpayOrderId || `order_mock_${Date.now()}`,
        razorpayPaymentId: razorpayPaymentId || `pay_mock_${Date.now()}`,
        razorpaySignature: razorpaySignature || 'mock_sig',
        amount: order.totalAmount,
        currency: 'INR',
        status: 'captured',
        method: isMockMode ? 'simulated_upi' : 'cards',
      });

      // 3. Deduct Stock (since they paid now, cod did this earlier)
      for (const item of order.products) {
        await Product.findByIdAndUpdate(item.product, {
          $inc: { stock: -item.quantity },
        });
      }

      // 4. Clear Cart for the user
      const cart = await Cart.findOne({ user: req.user.id });
      if (cart) {
        cart.items = [];
        await cart.save();
      }

      // 5. Notify customer and farmers
      await Notification.create({
        user: req.user.id,
        title: 'Payment Successful',
        message: `Payment of ₹${order.totalAmount} for order ${order.orderId} was verified. Your products are being packed!`,
        type: 'order',
      });

      // Notify Farmers
      for (const item of order.products) {
        const farmerObj = await Farmer.findById(item.farmer);
        if (farmerObj) {
          await Notification.create({
            user: farmerObj.user,
            title: 'Paid Order Received',
            message: `Order ${order.orderId} containing your products has been paid. Ready to ship!`,
            type: 'order',
          });
        }
      }

      res.status(200).json({
        success: true,
        message: 'Payment verified successfully and order updated.',
        data: order,
      });
    } else {
      // Failed verification
      order.paymentStatus = 'failed';
      await order.save();

      res.status(400).json({ success: false, message: 'Invalid payment signature verification failed.' });
    }
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get payment history for user (Customer or Farmer)
// @route   GET /api/payments/history
// @access  Private
exports.getPaymentHistory = async (req, res) => {
  try {
    let payments;

    if (req.user.role === 'admin') {
      payments = await Payment.find().populate('orderId').sort('-createdAt');
    } else if (req.user.role === 'farmer') {
      const farmer = await Farmer.findOne({ user: req.user.id });
      // Find orders belonging to farmer
      const orders = await Order.find({ 'products.farmer': farmer._id });
      const orderIds = orders.map((o) => o._id);
      
      payments = await Payment.find({ orderId: { $in: orderIds } })
        .populate('orderId')
        .sort('-createdAt');
    } else {
      // Customer: find payments for their orders
      const orders = await Order.find({ customer: req.user.id });
      const orderIds = orders.map((o) => o._id);
      
      payments = await Payment.find({ orderId: { $in: orderIds } })
        .populate('orderId')
        .sort('-createdAt');
    }

    res.status(200).json({ success: true, count: payments.length, data: payments });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
