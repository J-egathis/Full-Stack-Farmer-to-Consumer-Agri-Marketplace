const Review = require('../models/Review');
const Product = require('../models/Product');
const Farmer = require('../models/Farmer');

// @desc    Get reviews for a product
// @route   GET /api/reviews/product/:productId
// @access  Public
exports.getProductReviews = async (req, res) => {
  try {
    const reviews = await Review.find({ product: req.params.productId })
      .populate('user', 'name')
      .sort('-createdAt');

    res.status(200).json({ success: true, count: reviews.length, data: reviews });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get reviews for a farmer
// @route   GET /api/reviews/farmer/:farmerId
// @access  Public
exports.getFarmerReviews = async (req, res) => {
  try {
    const reviews = await Review.find({ farmer: req.params.farmerId })
      .populate('user', 'name')
      .populate('product', 'name')
      .sort('-createdAt');

    res.status(200).json({ success: true, count: reviews.length, data: reviews });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Add a review for a product
// @route   POST /api/reviews
// @access  Private (Customer)
exports.addReview = async (req, res) => {
  try {
    const { productId, rating, comment } = req.body;

    const product = await Product.findById(productId);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    // Check if user has already reviewed the product
    const existingReview = await Review.findOne({ product: productId, user: req.user.id });
    if (existingReview) {
      return res.status(400).json({ success: false, message: 'You have already reviewed this product' });
    }

    // Create review
    const review = await Review.create({
      user: req.user.id,
      product: productId,
      farmer: product.farmer,
      rating: Number(rating),
      comment,
    });

    // Update farmer average rating dynamically
    const farmerReviews = await Review.find({ farmer: product.farmer });
    if (farmerReviews.length > 0) {
      const avg = farmerReviews.reduce((acc, r) => acc + r.rating, 0) / farmerReviews.length;
      await Farmer.findByIdAndUpdate(product.farmer, {
        ratings: Math.round(avg * 10) / 10,
        reviewsCount: farmerReviews.length,
      });
    }

    res.status(201).json({ success: true, data: review });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
