const Order = require('../models/Order');
const Product = require('../models/Product');
const Farmer = require('../models/Farmer');
const Cart = require('../models/Cart');
const Notification = require('../models/Notification');
const Razorpay = require('razorpay');

// Helper to initialize Razorpay (checks credentials)
const getRazorpayInstance = () => {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;

  if (!keyId || keyId.includes('your_key_id') || !keySecret) {
    return null; // Mock mode
  }

  return new Razorpay({
    key_id: keyId,
    key_secret: keySecret,
  });
};

// @desc    Create a new order
// @route   POST /api/orders
// @access  Private
exports.createOrder = async (req, res) => {
  try {
    const { deliveryAddress, paymentMethod } = req.body;

    // Get customer's cart
    const cart = await Cart.findOne({ user: req.user.id }).populate('items.product');

    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ success: false, message: 'Your cart is empty' });
    }

    let totalAmount = 0;
    const orderProducts = [];

    // Check stock availability and prepare product list
    for (const item of cart.items) {
      const product = item.product;

      if (!product || product.status !== 'active') {
        return res.status(400).json({ success: false, message: 'One or more products in your cart are no longer available.' });
      }

      if (product.stock < item.quantity) {
        return res.status(400).json({ success: false, message: `Insufficient stock for ${product.name}. Only ${product.stock} units available.` });
      }

      const itemCost = product.price * item.quantity;
      totalAmount += itemCost;

      orderProducts.push({
        product: product._id,
        quantity: item.quantity,
        price: product.price,
        farmer: product.farmer,
      });
    }

    // Generate unique human-readable order ID
    const orderId = `FD-${Date.now()}-${Math.floor(1000 + Math.random() * 9000)}`;

    // Create the order in the database
    const order = await Order.create({
      orderId,
      customer: req.user.id,
      products: orderProducts,
      totalAmount,
      paymentMethod,
      paymentStatus: paymentMethod === 'cod' ? 'pending' : 'pending',
      deliveryAddress,
      status: 'pending',
    });

    // If Razorpay, generate the Razorpay Order
    let razorpayOrderData = null;
    if (paymentMethod === 'razorpay') {
      const rzp = getRazorpayInstance();
      if (rzp) {
        try {
          const options = {
            amount: Math.round(totalAmount * 100), // amount in paisa
            currency: 'INR',
            receipt: orderId,
          };
          const rzpOrder = await rzp.orders.create(options);
          razorpayOrderData = {
            id: rzpOrder.id,
            amount: rzpOrder.amount,
            key: process.env.RAZORPAY_KEY_ID,
          };
        } catch (rzpErr) {
          console.error('Razorpay Order creation failed, falling back to mock payment:', rzpErr);
          // Fallback to simulated razorpay order
          razorpayOrderData = {
            id: `rzp_mock_${Date.now()}`,
            amount: totalAmount * 100,
            key: 'rzp_test_mock_mode',
            isMock: true,
          };
        }
      } else {
        // Simulated Razorpay Order details
        razorpayOrderData = {
          id: `rzp_mock_${Date.now()}`,
          amount: totalAmount * 100,
          key: 'rzp_test_mock_mode',
          isMock: true,
        };
        console.log(`Razorpay in simulator mode. Mock Order ID: ${razorpayOrderData.id}`);
      }
    }

    // Deduct stock if Cash on Delivery
    if (paymentMethod === 'cod') {
      for (const item of cart.items) {
        await Product.findByIdAndUpdate(item.product._id, {
          $inc: { stock: -item.quantity },
        });
      }
      
      // Clear Cart
      cart.items = [];
      await cart.save();

      // Notify customer and farmers
      await Notification.create({
        user: req.user.id,
        title: 'Order Placed Successfully',
        message: `Your order ${orderId} has been placed. You will pay cash on delivery.`,
        type: 'order',
      });

      // Notify Farmers
      const farmerIds = [...new Set(orderProducts.map((p) => p.farmer.toString()))];
      for (const fId of farmerIds) {
        const farmerObj = await Farmer.findById(fId);
        if (farmerObj) {
          await Notification.create({
            user: farmerObj.user,
            title: 'New Order Received',
            message: `You have received a new order ${orderId}. Please check your dashboard to accept and pack.`,
            type: 'order',
          });
        }
      }
    }

    res.status(201).json({
      success: true,
      message: 'Order created successfully',
      data: order,
      razorpay: razorpayOrderData,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get user (customer) orders
// @route   GET /api/orders/my-orders
// @access  Private
exports.getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ customer: req.user.id })
      .populate({
        path: 'products.product',
        select: 'name images unit isOrganic',
      })
      .sort('-createdAt');

    res.status(200).json({ success: true, count: orders.length, data: orders });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get farmer orders
// @route   GET /api/orders/farmer-orders
// @access  Private (Farmer)
exports.getFarmerOrders = async (req, res) => {
  try {
    const farmer = await Farmer.findOne({ user: req.user.id });
    if (!farmer) {
      return res.status(400).json({ success: false, message: 'Farmer profile not found' });
    }

    // Find orders containing products from this farmer
    const orders = await Order.find({
      'products.farmer': farmer._id,
    })
      .populate({
        path: 'products.product',
        select: 'name images unit isOrganic farmer',
      })
      .populate('customer', 'name email')
      .sort('-createdAt');

    // Filter products within each order to only show this farmer's products
    const filteredOrders = orders.map((o) => {
      const orderObj = o.toObject();
      orderObj.products = orderObj.products.filter(
        (p) => p.product.farmer.toString() === farmer._id.toString()
      );
      return orderObj;
    });

    res.status(200).json({ success: true, count: filteredOrders.length, data: filteredOrders });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get single order details
// @route   GET /api/orders/:id
// @access  Private
exports.getOrderDetails = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('customer', 'name email')
      .populate({
        path: 'products.product',
        select: 'name images price unit isOrganic',
        populate: {
          path: 'farmer',
          populate: { path: 'user', select: 'name' },
        },
      });

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    // Verify authorized user (Customer of the order, or a farmer in the order, or admin)
    const isCustomer = order.customer._id.toString() === req.user.id;
    const isAdmin = req.user.role === 'admin';
    let isFarmer = false;

    if (req.user.role === 'farmer') {
      const farmer = await Farmer.findOne({ user: req.user.id });
      if (farmer) {
        isFarmer = order.products.some((p) => p.farmer.toString() === farmer._id.toString());
      }
    }

    if (!isCustomer && !isAdmin && !isFarmer) {
      return res.status(401).json({ success: false, message: 'Not authorized to view this order details' });
    }

    res.status(200).json({ success: true, data: order });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Update order status (Farmer or Admin)
// @route   PUT /api/orders/:id/status
// @access  Private (Farmer or Admin)
exports.updateOrderStatus = async (req, res) => {
  try {
    const { status, note } = req.body;
    let order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    const isAdmin = req.user.role === 'admin';
    let isFarmer = false;
    let farmer = null;

    if (req.user.role === 'farmer') {
      farmer = await Farmer.findOne({ user: req.user.id });
      if (farmer) {
        isFarmer = order.products.some((p) => p.farmer.toString() === farmer._id.toString());
      }
    }

    if (!isAdmin && !isFarmer) {
      return res.status(401).json({ success: false, message: 'Not authorized to update status' });
    }

    // Update global status
    order.status = status;

    // Add to timeline
    order.timeline.push({
      status,
      timestamp: new Date(),
      note: note || `Order status updated to ${status}.`,
    });

    await order.save();

    // Send status notification to customer
    await Notification.create({
      user: order.customer,
      title: `Order Status: ${status.toUpperCase()}`,
      message: `Your order ${order.orderId} status has been updated to: ${status}.`,
      type: 'shipping',
    });

    res.status(200).json({ success: true, data: order });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get all orders (Admin only)
// @route   GET /api/orders/all
// @access  Private (Admin)
exports.getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .populate('customer', 'name email')
      .populate({
        path: 'products.product',
        select: 'name images price unit isOrganic',
      })
      .sort('-createdAt');

    res.status(200).json({ success: true, count: orders.length, data: orders });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
