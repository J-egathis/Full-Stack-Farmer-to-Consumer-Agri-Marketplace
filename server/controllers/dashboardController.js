const User = require('../models/User');
const Farmer = require('../models/Farmer');
const Product = require('../models/Product');
const Order = require('../models/Order');
const Category = require('../models/Category');
const Review = require('../models/Review');
const Wishlist = require('../models/Wishlist');

// @desc    Get dashboard metrics for Customer, Farmer, or Admin
// @route   GET /api/dashboard
// @access  Private
exports.getDashboardMetrics = async (req, res) => {
  try {
    const role = req.user.role;

    if (role === 'admin') {
      // ADMIN PANEL METRICS
      const customersCount = await User.countDocuments({ role: 'customer' });
      const farmersCount = await User.countDocuments({ role: 'farmer' });
      const productsCount = await Product.countDocuments();
      const ordersCount = await Order.countDocuments();
      const categoriesCount = await Category.countDocuments();
      const reviewsCount = await Review.countDocuments();

      // Total earnings (completed orders)
      const completedOrders = await Order.find({ paymentStatus: 'paid' });
      const totalRevenue = completedOrders.reduce((acc, order) => acc + order.totalAmount, 0);

      // Latest orders
      const latestOrders = await Order.find()
        .populate('customer', 'name email')
        .sort('-createdAt')
        .limit(5);

      // Top Selling Products based on quantity sold in orders
      const topSelling = await Order.aggregate([
        { $unwind: '$products' },
        {
          $group: {
            _id: '$products.product',
            soldQty: { $sum: '$products.quantity' },
            revenue: { $sum: { $multiply: ['$products.price', '$products.quantity'] } },
          },
        },
        { $sort: { soldQty: -1 } },
        { $limit: 5 },
      ]);
      const populatedTopSelling = await Product.populate(topSelling, { path: '_id', select: 'name images price unit' });

      return res.status(200).json({
        success: true,
        role: 'admin',
        metrics: {
          customersCount,
          farmersCount,
          productsCount,
          ordersCount,
          categoriesCount,
          reviewsCount,
          totalRevenue,
        },
        latestOrders,
        topSelling: populatedTopSelling,
      });
    }

    if (role === 'farmer') {
      // FARMER DASHBOARD METRICS
      const farmer = await Farmer.findOne({ user: req.user.id });
      if (!farmer) {
        return res.status(404).json({ success: false, message: 'Farmer profile not found' });
      }

      // Products count
      const productsCount = await Product.countDocuments({ farmer: farmer._id });

      // Find orders containing farmer's products
      const orders = await Order.find({ 'products.farmer': farmer._id }).populate('customer', 'name');

      let totalRevenue = 0;
      let itemsSold = 0;
      let pendingOrdersCount = 0;
      let activeOrdersCount = 0;
      let completedOrdersCount = 0;

      orders.forEach((order) => {
        // Filter products matching this farmer
        const farmerProducts = order.products.filter(
          (p) => p.farmer.toString() === farmer._id.toString()
        );

        const orderAmountForFarmer = farmerProducts.reduce(
          (sum, item) => sum + item.price * item.quantity,
          0
        );

        const orderItemsCount = farmerProducts.reduce((sum, item) => sum + item.quantity, 0);

        if (order.paymentStatus === 'paid' || order.status === 'delivered') {
          totalRevenue += orderAmountForFarmer;
        }

        itemsSold += orderItemsCount;

        if (order.status === 'pending') {
          pendingOrdersCount++;
        } else if (order.status === 'delivered') {
          completedOrdersCount++;
        } else if (['accepted', 'packed', 'shipped'].includes(order.status)) {
          activeOrdersCount++;
        }
      });

      // Latest reviews for farmer
      const latestReviews = await Review.find({ farmer: farmer._id })
        .populate('user', 'name')
        .populate('product', 'name')
        .sort('-createdAt')
        .limit(5);

      // Low stock products warning
      const lowStockProducts = await Product.find({ farmer: farmer._id, stock: { $lt: 10 } });

      return res.status(200).json({
        success: true,
        role: 'farmer',
        metrics: {
          productsCount,
          totalOrders: orders.length,
          totalRevenue,
          itemsSold,
          pendingOrders: pendingOrdersCount,
          activeOrders: activeOrdersCount,
          completedOrders: completedOrdersCount,
          rating: farmer.ratings,
          reviewsCount: farmer.reviewsCount,
        },
        latestReviews,
        lowStockProducts,
      });
    }

    // CUSTOMER DASHBOARD METRICS
    const ordersCount = await Order.countDocuments({ customer: req.user.id });
    const wishlist = await Wishlist.findOne({ user: req.user.id });
    const wishlistCount = wishlist ? wishlist.products.length : 0;

    const myOrders = await Order.find({ customer: req.user.id }).sort('-createdAt');
    const totalSpent = myOrders
      .filter((o) => o.paymentStatus === 'paid')
      .reduce((sum, o) => sum + o.totalAmount, 0);

    const latestOrders = myOrders.slice(0, 5);

    res.status(200).json({
      success: true,
      role: 'customer',
      metrics: {
        ordersCount,
        wishlistCount,
        totalSpent,
      },
      latestOrders,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
