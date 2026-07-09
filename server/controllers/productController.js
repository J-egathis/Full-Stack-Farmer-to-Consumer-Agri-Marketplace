const Product = require('../models/Product');
const Farmer = require('../models/Farmer');
const Category = require('../models/Category');
const { fallbackProducts } = require('../utils/fallbackData');

// @desc    Get all products (with search, filter, sort, pagination)
// @route   GET /api/products
// @access  Public
exports.getProducts = async (req, res) => {
  try {
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState !== 1) {
      throw new Error('Database offline');
    }
    let query;

    // Copy req.query
    const reqQuery = { ...req.query };

    // Fields to exclude from matching
    const removeFields = ['select', 'sort', 'page', 'limit', 'search', 'category', 'minPrice', 'maxPrice', 'isOrganic', 'lat', 'lng', 'maxDistance'];

    // Loop over removeFields and delete them from reqQuery
    removeFields.forEach((param) => delete reqQuery[param]);

    // Create query string
    let queryStr = JSON.stringify(reqQuery);

    // Create operators ($gt, $gte, etc)
    queryStr = queryStr.replace(/\b(gt|gte|lt|lte|in)\b/g, (match) => `$${match}`);

    // Finding resource
    let dbQueryObj = JSON.parse(queryStr);

    // Add search filter if present
    if (req.query.search) {
      dbQueryObj.$or = [
        { name: { $regex: req.query.search, $options: 'i' } },
        { description: { $regex: req.query.search, $options: 'i' } },
      ];
    }

    // Add category filter by category ID or Category Slug
    if (req.query.category) {
      const categoryObj = await Category.findOne({
        $or: [{ _id: req.query.category.match(/^[0-9a-fA-F]{24}$/) ? req.query.category : null }, { slug: req.query.category }],
      });
      if (categoryObj) {
        dbQueryObj.category = categoryObj._id;
      } else {
        // If category is not found, return empty results
        return res.status(200).json({ success: true, count: 0, pagination: {}, data: [] });
      }
    }

    // Add organic filter
    if (req.query.isOrganic) {
      dbQueryObj.isOrganic = req.query.isOrganic === 'true';
    }

    // Add price range filter
    if (req.query.minPrice || req.query.maxPrice) {
      dbQueryObj.price = {};
      if (req.query.minPrice) {
        dbQueryObj.price.$gte = parseFloat(req.query.minPrice);
      }
      if (req.query.maxPrice) {
        dbQueryObj.price.$lte = parseFloat(req.query.maxPrice);
      }
    }

    // Nearest farmer filter using GeoSpatial query
    if (req.query.lat && req.query.lng) {
      const lat = parseFloat(req.query.lat);
      const lng = parseFloat(req.query.lng);
      const maxDistance = parseFloat(req.query.maxDistance || 50) * 1000; // default 50km in meters

      // Find farmers within distance
      const nearbyFarmers = await Farmer.find({
        location: {
          $near: {
            $geometry: {
              type: 'Point',
              coordinates: [lng, lat],
            },
            $maxDistance: maxDistance,
          },
        },
      });

      const farmerIds = nearbyFarmers.map((f) => f._id);
      dbQueryObj.farmer = { $in: farmerIds };
    }

    query = Product.find(dbQueryObj).populate({
      path: 'farmer',
      populate: { path: 'user', select: 'name' },
    }).populate('category');

    // Sort
    if (req.query.sort) {
      const sortBy = req.query.sort.split(',').join(' ');
      
      if (sortBy === 'newest') {
        query = query.sort('-createdAt');
      } else if (sortBy === 'price-low') {
        query = query.sort('price');
      } else if (sortBy === 'price-high') {
        query = query.sort('-price');
      } else if (sortBy === 'popular') {
        query = query.sort('-rating');
      } else {
        query = query.sort(sortBy);
      }
    } else {
      query = query.sort('-createdAt'); // Default sort: newest
    }

    // Pagination
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 12;
    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;
    const total = await Product.countDocuments(dbQueryObj);

    query = query.skip(startIndex).limit(limit);

    // Executing query
    const products = await query;

    // Pagination result
    const pagination = {};

    if (endIndex < total) {
      pagination.next = {
        page: page + 1,
        limit,
      };
    }

    if (startIndex > 0) {
      pagination.prev = {
        page: page - 1,
        limit,
      };
    }

    res.status(200).json({
      success: true,
      count: products.length,
      total,
      pagination,
      data: products,
    });
  } catch (err) {
    let list = [...fallbackProducts];

    // Simulate search
    if (req.query.search) {
      const s = req.query.search.toLowerCase();
      list = list.filter(p => p.name.toLowerCase().includes(s) || p.description.toLowerCase().includes(s));
    }

    // Simulate category filter
    if (req.query.category) {
      const c = req.query.category.toLowerCase();
      list = list.filter(p => p.category.slug === c || p.category._id === c);
    }

    // Simulate organic filter
    if (req.query.isOrganic) {
      list = list.filter(p => p.isOrganic === (req.query.isOrganic === 'true'));
    }

    // Simulate maxPrice filter
    if (req.query.maxPrice) {
      const maxPrice = parseFloat(req.query.maxPrice);
      list = list.filter(p => p.price <= maxPrice);
    }

    // Simulate sorting
    if (req.query.sort) {
      if (req.query.sort === 'price-low') {
        list.sort((a, b) => a.price - b.price);
      } else if (req.query.sort === 'price-high') {
        list.sort((a, b) => b.price - a.price);
      } else if (req.query.sort === 'popular') {
        list.sort((a, b) => b.rating - a.rating);
      }
    }

    res.status(200).json({
      success: true,
      count: list.length,
      total: list.length,
      pagination: {},
      data: list,
    });
  }
};

// @desc    Get single product details
// @route   GET /api/products/:id
// @access  Public
exports.getProduct = async (req, res) => {
  try {
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState !== 1) {
      throw new Error('Database offline');
    }
    const product = await Product.findById(req.params.id)
      .populate({
        path: 'farmer',
        populate: { path: 'user', select: 'name email' },
      })
      .populate('category');

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    res.status(200).json({ success: true, data: product });
  } catch (err) {
    const product = fallbackProducts.find(p => p._id === req.params.id);
    if (product) {
      return res.status(200).json({ success: true, data: product });
    }
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Create a product (Farmer only)
// @route   POST /api/products
// @access  Private (Farmer)
exports.createProduct = async (req, res) => {
  try {
    const farmer = await Farmer.findOne({ user: req.user.id });
    if (!farmer) {
      return res.status(400).json({ success: false, message: 'Only registered farmers can add products' });
    }

    req.body.farmer = farmer._id;

    // Handle images uploaded
    if (req.uploadedImageUrl) {
      req.body.images = [req.uploadedImageUrl];
    } else if (req.body.image) {
      req.body.images = [req.body.image];
    }

    // Verify category exists
    const category = await Category.findById(req.body.category);
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    const product = await Product.create(req.body);

    res.status(201).json({ success: true, data: product });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Update product
// @route   PUT /api/products/:id
// @access  Private (Farmer or Admin)
exports.updateProduct = async (req, res) => {
  try {
    let product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    // Make sure user is the product owner (farmer) or admin
    const farmerProfile = await Farmer.findOne({ user: req.user.id });
    const isOwner = farmerProfile && product.farmer.toString() === farmerProfile._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      return res.status(401).json({ success: false, message: 'Not authorized to update this product' });
    }

    if (req.uploadedImageUrl) {
      req.body.images = [req.uploadedImageUrl];
    }

    product = await Product.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({ success: true, data: product });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Delete product
// @route   DELETE /api/products/:id
// @access  Private (Farmer or Admin)
exports.deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    // Make sure user is owner or admin
    const farmerProfile = await Farmer.findOne({ user: req.user.id });
    const isOwner = farmerProfile && product.farmer.toString() === farmerProfile._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isAdmin) {
      return res.status(401).json({ success: false, message: 'Not authorized to delete this product' });
    }

    await Product.findByIdAndDelete(req.params.id);

    res.status(200).json({ success: true, message: 'Product deleted successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    AI Smart Search Suggestions
// @route   GET /api/products/suggestions
// @access  Public
exports.getSearchSuggestions = async (req, res) => {
  try {
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState !== 1) {
      throw new Error('Database offline');
    }
    const query = req.query.q || '';
    if (query.trim().length === 0) {
      return res.status(200).json({ success: true, data: [] });
    }

    // Fetch product names matching query prefix
    const products = await Product.find({
      name: { $regex: `^${query}`, $options: 'i' },
    })
      .limit(6)
      .select('name');

    // Fetch categories matching query prefix
    const categories = await Category.find({
      name: { $regex: `^${query}`, $options: 'i' },
    })
      .limit(3)
      .select('name');

    const suggestions = [
      ...products.map((p) => ({ type: 'product', text: p.name })),
      ...categories.map((c) => ({ type: 'category', text: c.name })),
    ];

    res.status(200).json({ success: true, data: suggestions });
  } catch (err) {
    const q = req.query.q ? req.query.q.toLowerCase() : '';
    const suggestions = [
      ...fallbackProducts.filter(p => p.name.toLowerCase().startsWith(q)).map(p => ({ type: 'product', text: p.name })),
      ...['Vegetables', 'Fruits', 'Grains & Rice', 'Millets', 'Dairy & Milk'].filter(c => c.toLowerCase().startsWith(q)).map(c => ({ type: 'category', text: c }))
    ].slice(0, 6);
    res.status(200).json({ success: true, data: suggestions });
  }
};

// @desc    AI Seasonal Product Suggestions
// @route   GET /api/products/seasonal
// @access  Public
exports.getSeasonalProducts = async (req, res) => {
  try {
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState !== 1) {
      throw new Error('Database offline');
    }
    const month = new Date().getMonth(); // 0 = Jan, 6 = Jul, etc.
    let season = 'monsoon';
    let keywords = ['ginger', 'turmeric', 'corn', 'pear', 'monsoon', 'millets', 'flower'];

    if (month >= 10 || month <= 1) {
      // Nov, Dec, Jan, Feb
      season = 'winter';
      keywords = ['carrot', 'radish', 'spinach', 'pea', 'apple', 'orange', 'broccoli'];
    } else if (month >= 2 && month <= 5) {
      // Mar, Apr, May, Jun
      season = 'summer';
      keywords = ['mango', 'watermelon', 'cucumber', 'mint', 'millet', 'lemon', 'musk'];
    }

    // Find products containing these keywords in their name/description
    const orCondition = keywords.map((k) => ({ name: { $regex: k, $options: 'i' } }));
    
    // Fallback: if no specific seasonal items, return top products
    let products = await Product.find({ $or: orCondition })
      .limit(6)
      .populate({
        path: 'farmer',
        populate: { path: 'user', select: 'name' },
      });

    if (products.length === 0) {
      products = await Product.find({}).limit(6).populate({
        path: 'farmer',
        populate: { path: 'user', select: 'name' },
      });
    }

    res.status(200).json({
      success: true,
      season,
      message: `AI recommendation for ${season} crops and products`,
      data: products,
    });
  } catch (err) {
    const month = new Date().getMonth();
    let season = 'monsoon';
    if (month >= 10 || month <= 1) {
      season = 'winter';
    } else if (month >= 2 && month <= 5) {
      season = 'summer';
    }
    res.status(200).json({
      success: true,
      season,
      message: `AI recommendation for ${season} crops and products`,
      data: fallbackProducts.slice(0, 6),
    });
  }
};

// @desc    AI Product Recommendation (Similar Products)
// @route   GET /api/products/:id/recommendations
// @access  Public
exports.getProductRecommendations = async (req, res) => {
  try {
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState !== 1) {
      throw new Error('Database offline');
    }
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    // Find products of same category, excluding itself
    let recommendations = await Product.find({
      category: product.category,
      _id: { $ne: product._id },
    })
      .limit(4)
      .populate({
        path: 'farmer',
        populate: { path: 'user', select: 'name' },
      });

    // If less than 4, find products by the same farmer
    if (recommendations.length < 4) {
      const countNeeded = 4 - recommendations.length;
      const alreadyPulledIds = recommendations.map((r) => r._id).concat(product._id);
      
      const extra = await Product.find({
        farmer: product.farmer,
        _id: { $not: { $in: alreadyPulledIds } },
      })
        .limit(countNeeded)
        .populate({
          path: 'farmer',
          populate: { path: 'user', select: 'name' },
        });

      recommendations = recommendations.concat(extra);
    }

    res.status(200).json({ success: true, data: recommendations });
  } catch (err) {
    const id = req.params.id;
    const recommendations = fallbackProducts.filter(p => p._id !== id).slice(0, 4);
    res.status(200).json({ success: true, data: recommendations });
  }
};
