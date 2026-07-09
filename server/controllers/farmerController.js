const Farmer = require('../models/Farmer');
const User = require('../models/User');
const { fallbackFarmers } = require('../utils/fallbackData');

// @desc    Get all approved farmers
// @route   GET /api/farmers
// @access  Public
exports.getFarmers = async (req, res) => {
  try {
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState !== 1) {
      throw new Error('Database offline');
    }
    const filter = { status: 'approved' };

    // Search by village
    if (req.query.village) {
      filter.village = { $regex: req.query.village, $options: 'i' };
    }

    // Filter by organic certified
    if (req.query.organicCertified) {
      filter.organicCertified = req.query.organicCertified === 'true';
    }

    let query = Farmer.find(filter).populate('user', 'name email');

    // Search by farmer name
    if (req.query.search) {
      const users = await User.find({
        name: { $regex: req.query.search, $options: 'i' },
        role: 'farmer',
      }).select('_id');
      const userIds = users.map((u) => u._id);
      filter.user = { $in: userIds };
      query = Farmer.find(filter).populate('user', 'name email');
    }

    const farmers = await query;

    res.status(200).json({ success: true, count: farmers.length, data: farmers });
  } catch (err) {
    let list = [...fallbackFarmers];
    if (req.query.search) {
      const s = req.query.search.toLowerCase();
      list = list.filter(f => f.user.name.toLowerCase().includes(s));
    }
    if (req.query.organicCertified) {
      list = list.filter(f => f.organicCertified === (req.query.organicCertified === 'true'));
    }
    res.status(200).json({ success: true, count: list.length, data: list });
  }
};

// @desc    Get single farmer profile
// @route   GET /api/farmers/:id
// @access  Public
exports.getFarmer = async (req, res) => {
  try {
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState !== 1) {
      throw new Error('Database offline');
    }
    const farmer = await Farmer.findById(req.params.id).populate('user', 'name email');

    if (!farmer) {
      return res.status(404).json({ success: false, message: 'Farmer not found' });
    }

    res.status(200).json({ success: true, data: farmer });
  } catch (err) {
    const farmer = fallbackFarmers.find(f => f._id === req.params.id);
    if (farmer) {
      return res.status(200).json({ success: true, data: farmer });
    }
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Update farmer profile (Farmer dashboard setting)
// @route   PUT /api/farmers/profile
// @access  Private (Farmer)
exports.updateFarmerProfile = async (req, res) => {
  try {
    let farmer = await Farmer.findOne({ user: req.user.id });

    if (!farmer) {
      return res.status(404).json({ success: false, message: 'Farmer profile not found' });
    }

    const {
      village,
      experience,
      farmSize,
      organicCertified,
      phone,
      address,
      latitude,
      longitude,
      bio,
    } = req.body;

    const updateFields = {
      village: village || farmer.village,
      experience: experience ? Number(experience) : farmer.experience,
      farmSize: farmSize ? Number(farmSize) : farmer.farmSize,
      organicCertified: organicCertified !== undefined ? (organicCertified === 'true' || organicCertified === true) : farmer.organicCertified,
      phone: phone || farmer.phone,
      address: address || farmer.address,
      bio: bio || farmer.bio,
    };

    if (latitude && longitude) {
      updateFields.location = {
        type: 'Point',
        coordinates: [parseFloat(longitude), parseFloat(latitude)],
      };
    }

    if (req.uploadedImageUrl) {
      updateFields.photo = req.uploadedImageUrl;
    }

    farmer = await Farmer.findOneAndUpdate({ user: req.user.id }, updateFields, {
      new: true,
      runValidators: true,
    }).populate('user', 'name email');

    res.status(200).json({ success: true, data: farmer });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
