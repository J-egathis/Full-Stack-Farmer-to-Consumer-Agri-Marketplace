const User = require('../models/User');
const Address = require('../models/Address');
const Notification = require('../models/Notification');
const Product = require('../models/Product');
const Farmer = require('../models/Farmer');

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private
exports.updateProfile = async (req, res) => {
  try {
    const fieldsToUpdate = {
      name: req.body.name,
      email: req.body.email,
    };

    const user = await User.findByIdAndUpdate(req.user.id, fieldsToUpdate, {
      new: true,
      runValidators: true,
    });

    res.status(200).json({ success: true, data: user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get user addresses
// @route   GET /api/users/addresses
// @access  Private
exports.getAddresses = async (req, res) => {
  try {
    let addressDoc = await Address.findOne({ user: req.user.id });
    if (!addressDoc) {
      addressDoc = await Address.create({ user: req.user.id, addresses: [] });
    }
    res.status(200).json({ success: true, data: addressDoc.addresses });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Add new address
// @route   POST /api/users/addresses
// @access  Private
exports.addAddress = async (req, res) => {
  try {
    const { name, phone, street, city, state, zipCode, country, isDefault } = req.body;

    let addressDoc = await Address.findOne({ user: req.user.id });
    if (!addressDoc) {
      addressDoc = await Address.create({ user: req.user.id, addresses: [] });
    }

    if (isDefault) {
      // Set all other addresses isDefault to false
      addressDoc.addresses.forEach((addr) => {
        addr.isDefault = false;
      });
    }

    addressDoc.addresses.push({
      name,
      phone,
      street,
      city,
      state,
      zipCode,
      country: country || 'India',
      isDefault: isDefault === true || isDefault === 'true',
    });

    await addressDoc.save();
    res.status(201).json({ success: true, data: addressDoc.addresses });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Delete address
// @route   DELETE /api/users/addresses/:addressId
// @access  Private
exports.deleteAddress = async (req, res) => {
  try {
    const addressDoc = await Address.findOne({ user: req.user.id });
    if (!addressDoc) {
      return res.status(404).json({ success: false, message: 'Address records not found' });
    }

    addressDoc.addresses = addressDoc.addresses.filter(
      (addr) => addr._id.toString() !== req.params.addressId
    );

    await addressDoc.save();
    res.status(200).json({ success: true, data: addressDoc.addresses });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get user notifications
// @route   GET /api/users/notifications
// @access  Private
exports.getNotifications = async (req, res) => {
  try {
    const notifications = await Notification.find({ user: req.user.id })
      .sort('-createdAt')
      .limit(20);

    res.status(200).json({ success: true, count: notifications.length, data: notifications });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Mark notifications as read
// @route   PUT /api/users/notifications/read
// @access  Private
exports.markNotificationsRead = async (req, res) => {
  try {
    await Notification.updateMany({ user: req.user.id, read: false }, { read: true });
    res.status(200).json({ success: true, message: 'Notifications marked as read' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    AI Smart Chat Assistant
// @route   POST /api/users/chat
// @access  Public
exports.aiChatAssistant = async (req, res) => {
  try {
    const { message } = req.body;
    if (!message || message.trim() === '') {
      return res.status(400).json({ success: false, message: 'Message is required' });
    }

    const lowerMessage = message.toLowerCase();
    let reply = '';
    let suggestions = [];

    // Simple keyword-based AI NLP router for local mock
    if (lowerMessage.includes('hello') || lowerMessage.includes('hi') || lowerMessage.includes('hey')) {
      reply = "Hello! I am your FarmDirect AI Assistant. How can I help you today? You can ask me to recommend seasonal crops, suggest products from nearby farmers, or find specific items like organic fruits and vegetables!";
    } else if (lowerMessage.includes('organic') || lowerMessage.includes('pure') || lowerMessage.includes('healthy')) {
      reply = "Organic items are grown without chemical pesticides or fertilizers, certified directly. Here are some featured organic items available in our marketplace:";
      suggestions = await Product.find({ isOrganic: true }).limit(3).populate({ path: 'farmer', populate: { path: 'user', select: 'name' } });
    } else if (lowerMessage.includes('season') || lowerMessage.includes('weather') || lowerMessage.includes('summer') || lowerMessage.includes('winter') || lowerMessage.includes('monsoon')) {
      const month = new Date().getMonth();
      let season = 'monsoon';
      if (month >= 10 || month <= 1) season = 'winter';
      else if (month >= 2 && month <= 5) season = 'summer';

      reply = `We are currently in the **${season}** season. Eating seasonal products supports local ecosystems and ensures peak nutrient intake. Here are my AI-curated seasonal suggestions for you:`;
      
      // Fetch some products matching season keywords
      const seasonKeywords = season === 'winter' ? ['carrot', 'spinach', 'apple'] : season === 'summer' ? ['mango', 'watermelon', 'millet'] : ['ginger', 'millets', 'corn'];
      suggestions = await Product.find({ name: { $regex: seasonKeywords.join('|'), $options: 'i' } }).limit(3).populate({ path: 'farmer', populate: { path: 'user', select: 'name' } });
      
      if (suggestions.length === 0) {
        suggestions = await Product.find({}).limit(3).populate({ path: 'farmer', populate: { path: 'user', select: 'name' } });
      }
    } else if (lowerMessage.includes('farmer') || lowerMessage.includes('village') || lowerMessage.includes('nearest')) {
      reply = "Our network connects you directly to rural farmers. Here are some of our highly rated local farmers you can order from:";
      const farmersList = await Farmer.find({ status: 'approved' }).limit(3).populate('user', 'name');
      
      // Map farmers to product suggestion mock format
      suggestions = farmersList.map((f) => ({
        _id: f._id,
        name: `${f.user.name}'s Farm`,
        description: `Located in ${f.village} with ${f.experience} years of experience. Certified Organic: ${f.organicCertified ? 'Yes' : 'No'}.`,
        images: [f.photo],
        price: f.farmSize,
        unit: 'Acres Farm',
        isFarmerProfile: true,
      }));
    } else if (lowerMessage.includes('fruit') || lowerMessage.includes('vegetable') || lowerMessage.includes('grain') || lowerMessage.includes('rice') || lowerMessage.includes('millet')) {
      // Find matches in DB
      let searchKey = 'vegetable';
      if (lowerMessage.includes('fruit')) searchKey = 'fruit';
      else if (lowerMessage.includes('grain') || lowerMessage.includes('rice')) searchKey = 'grain';
      else if (lowerMessage.includes('millet')) searchKey = 'millet';

      reply = `I found some fresh, farm-direct products under the **${searchKey}** category. Buying these supports local farmers directly:`;
      suggestions = await Product.find({ name: { $regex: searchKey, $options: 'i' } }).limit(3).populate({ path: 'farmer', populate: { path: 'user', select: 'name' } });
      
      if (suggestions.length === 0) {
        // Search by category
        suggestions = await Product.find({}).limit(3).populate({ path: 'farmer', populate: { path: 'user', select: 'name' } });
      }
    } else {
      reply = "I'm not sure I understood completely, but I can help you find fresh products! Would you like to check out some popular seasonal fruits and vegetables or explore nearby farmers?";
      suggestions = await Product.find({}).sort('-rating').limit(3).populate({ path: 'farmer', populate: { path: 'user', select: 'name' } });
    }

    res.status(200).json({
      success: true,
      reply,
      suggestions,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
