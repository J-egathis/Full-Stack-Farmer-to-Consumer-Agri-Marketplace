const Category = require('../models/Category');

// @desc    Get all categories
// @route   GET /api/categories
// @access  Public
exports.getCategories = async (req, res) => {
  try {
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState !== 1) {
      throw new Error('Database offline');
    }
    const categories = await Category.find();
    res.status(200).json({ success: true, count: categories.length, data: categories });
  } catch (err) {
    const fallbackCategories = [
      {
        _id: '64ab05001234567890111111',
        name: 'Vegetables',
        slug: 'vegetables',
        description: 'Fresh organic greens, root vegetables and more straight from farm soil.',
        icon: 'carrot',
        image: 'https://images.unsplash.com/photo-1597362925123-77861d3fbac7?auto=format&fit=crop&w=400&q=80',
      },
      {
        _id: '64ab05001234567890111112',
        name: 'Fruits',
        slug: 'fruits',
        description: 'Naturally sweetened, tree-ripened fresh seasonal fruits.',
        icon: 'apple',
        image: 'https://images.unsplash.com/photo-1619546813926-a78fa6372cd2?auto=format&fit=crop&w=400&q=80',
      },
      {
        _id: '64ab05001234567890111113',
        name: 'Grains & Rice',
        slug: 'grains-rice',
        description: 'Wheat, basmati rice, lentils, oats, and organic local grains.',
        icon: 'wheat',
        image: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=400&q=80',
      },
      {
        _id: '64ab05001234567890111114',
        name: 'Millets',
        slug: 'millets',
        description: 'Nutrient-rich, sustainable finger millets, pearl millets and sorghum.',
        icon: 'sprout',
        image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=400&q=80',
      },
      {
        _id: '64ab05001234567890111115',
        name: 'Dairy & Milk',
        slug: 'dairy-milk',
        description: 'Pure farm-fresh cow milk, homemade ghee, paneer, and butter.',
        icon: 'milk',
        image: 'https://images.unsplash.com/photo-1563636619-e9143da7973b?auto=format&fit=crop&w=400&q=80',
      },
      {
        _id: '64ab05001234567890111116',
        name: 'Eggs & Honey',
        slug: 'eggs-honey',
        description: 'Free-range poultry eggs and raw wild forest honey.',
        icon: 'egg',
        image: 'https://images.unsplash.com/photo-1506976785307-8732e854ad03?auto=format&fit=crop&w=400&q=80',
      }
    ];
    res.status(200).json({ success: true, count: fallbackCategories.length, data: fallbackCategories });
  }
};

// @desc    Create a category (Admin only)
// @route   POST /api/categories
// @access  Private (Admin)
exports.createCategory = async (req, res) => {
  try {
    const { name, description, icon } = req.body;

    let category = await Category.findOne({ name });
    if (category) {
      return res.status(400).json({ success: false, message: 'Category already exists' });
    }

    let imageUrl = '';
    if (req.uploadedImageUrl) {
      imageUrl = req.uploadedImageUrl;
    }

    category = await Category.create({
      name,
      description,
      icon,
      image: imageUrl,
    });

    res.status(201).json({ success: true, data: category });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// Seed default categories helper
exports.seedCategories = async () => {
  try {
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState !== 1) {
      console.log('Database offline. Skipping category seeding.');
      return;
    }
    const count = await Category.countDocuments();
    if (count > 0) return;

    const defaultCategories = [
      {
        name: 'Vegetables',
        description: 'Fresh organic greens, root vegetables and more straight from farm soil.',
        icon: 'carrot',
        image: 'https://images.unsplash.com/photo-1597362925123-77861d3fbac7?auto=format&fit=crop&w=400&q=80',
      },
      {
        name: 'Fruits',
        description: 'Naturally sweetened, tree-ripened fresh seasonal fruits.',
        icon: 'apple',
        image: 'https://images.unsplash.com/photo-1619546813926-a78fa6372cd2?auto=format&fit=crop&w=400&q=80',
      },
      {
        name: 'Grains & Rice',
        description: 'Wheat, basmati rice, lentils, oats, and organic local grains.',
        icon: 'wheat',
        image: 'https://images.unsplash.com/photo-1574323347407-f5e1ad6d020b?auto=format&fit=crop&w=400&q=80',
      },
      {
        name: 'Millets',
        description: 'Nutrient-rich, sustainable finger millets, pearl millets and sorghum.',
        icon: 'sprout',
        image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=400&q=80',
      },
      {
        name: 'Dairy & Milk',
        description: 'Pure farm-fresh cow milk, buffalo milk, homemade ghee, paneer, and butter.',
        icon: 'milk',
        image: 'https://images.unsplash.com/photo-1563636619-e9143da7973b?auto=format&fit=crop&w=400&q=80',
      },
      {
        name: 'Eggs & Honey',
        description: 'Free-range poultry eggs and raw wild forest honey.',
        icon: 'egg',
        image: 'https://images.unsplash.com/photo-1506976785307-8732e854ad03?auto=format&fit=crop&w=400&q=80',
      },
      {
        name: 'Organic Seeds',
        description: 'High-yield farming seeds, flowering seeds and edible nutrition seeds.',
        icon: 'flower',
        image: 'https://images.unsplash.com/photo-1530595467537-0b5996c41f2d?auto=format&fit=crop&w=400&q=80',
      },
    ];

    await Category.create(defaultCategories);
    console.log('Default categories successfully seeded.');
  } catch (error) {
    console.error('Error seeding categories:', error);
  }
};
