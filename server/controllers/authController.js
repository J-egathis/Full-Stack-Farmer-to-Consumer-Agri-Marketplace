const User = require('../models/User');
const Farmer = require('../models/Farmer');
const Cart = require('../models/Cart');
const Wishlist = require('../models/Wishlist');
const sendEmail = require('../utils/sendEmail');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

// Generate JWT token
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET || 'farmdirect_ultra_secure_secret_key_2026', {
    expiresIn: process.env.JWT_EXPIRE || '30d',
  });
};

// @desc    Register a new customer
// @route   POST /api/auth/register-customer
// @access  Public
exports.registerCustomer = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Check if user exists
    let user = await User.findOne({ email });
    if (user) {
      return res.status(400).json({ success: false, message: 'User already exists' });
    }

    // Create User
    user = await User.create({
      name,
      email,
      password,
      role: 'customer',
      isVerified: true,
    });

    // Create Cart and Wishlist for user
    await Cart.create({ user: user._id });
    await Wishlist.create({ user: user._id });

    // Send Welcome Email
    try {
      await sendEmail({
        email: user.email,
        subject: 'FarmDirect - Welcome!',
        message: `Hello ${user.name},\n\nWelcome to FarmDirect! Your account has been registered successfully.`,
        html: `<h3>Hello ${user.name},</h3><p>Welcome to FarmDirect!</p><p>Your account has been registered and verified successfully.</p>`,
      });
    } catch (emailErr) {
      console.error('Error sending welcome email:', emailErr);
    }

    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      message: 'Registration successful! Welcome to FarmDirect.',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isVerified: true,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Register a new farmer
// @route   POST /api/auth/register-farmer
// @access  Public
exports.registerFarmer = async (req, res) => {
  try {
    const {
      name,
      email,
      password,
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

    // Check if user exists
    let user = await User.findOne({ email });
    if (user) {
      return res.status(400).json({ success: false, message: 'User already exists' });
    }

    // Create User
    user = await User.create({
      name,
      email,
      password,
      role: 'farmer',
      isVerified: true,
    });

    // Handle organic certificate if uploaded in frontend
    let organicCertificateUrl = '';
    if (req.uploadedImageUrl) {
      organicCertificateUrl = req.uploadedImageUrl;
    }

    // Create Farmer profile
    const farmer = await Farmer.create({
      user: user._id,
      village,
      experience: Number(experience),
      farmSize: Number(farmSize),
      organicCertified: organicCertified === 'true' || organicCertified === true,
      organicCertificateUrl,
      phone,
      address,
      location: {
        type: 'Point',
        coordinates: [
          longitude ? parseFloat(longitude) : 77.5946,
          latitude ? parseFloat(latitude) : 12.9716,
        ],
      },
      bio,
      status: 'approved', // Auto-approved for simple onboarding in demo
    });

    // Create Wishlist (Farmers can also buy/wishlist things)
    await Wishlist.create({ user: user._id });

    // Send Welcome Email
    try {
      await sendEmail({
        email: user.email,
        subject: 'FarmDirect - Welcome Farmer!',
        message: `Hello Farmer ${user.name},\n\nThank you for choosing FarmDirect to grow your business! Your account has been registered successfully.`,
        html: `<h3>Hello Farmer ${user.name},</h3><p>Thank you for choosing FarmDirect to grow your business!</p><p>Your account has been registered and verified successfully.</p>`,
      });
    } catch (emailErr) {
      console.error('Error sending farmer welcome email:', emailErr);
    }

    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      message: 'Farmer registration successful! Welcome to FarmDirect.',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isVerified: true,
      },
      farmerProfile: farmer,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Verify OTP
// @route   POST /api/auth/verify-otp
// @access  Public
exports.verifyOtp = async (req, res) => {
  try {
    const { email, otp } = req.body;

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (user.isVerified) {
      return res.status(400).json({ success: false, message: 'Account is already verified' });
    }

    // Check if OTP matches and is not expired
    if (user.otp !== otp || user.otpExpires < Date.now()) {
      return res.status(400).json({ success: false, message: 'Invalid or expired OTP' });
    }

    // Set verified
    user.isVerified = true;
    user.otp = null;
    user.otpExpires = null;
    await user.save();

    const token = generateToken(user._id);

    // Get farmer profile if role is farmer
    let farmerProfile = null;
    if (user.role === 'farmer') {
      farmerProfile = await Farmer.findOne({ user: user._id });
    }

    res.status(200).json({
      success: true,
      message: 'Account verified successfully!',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isVerified: user.isVerified,
      },
      farmerProfile,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Login user
// @route   POST /api/auth/login
// @access  Public
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validate email & password
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Please provide email and password' });
    }

    // Check for user
    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Check if password matches
    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Auto-verify legacy users if not verified
    if (!user.isVerified) {
      user.isVerified = true;
      await user.save();
    }

    const token = generateToken(user._id);

    // Get farmer profile if role is farmer
    let farmerProfile = null;
    if (user.role === 'farmer') {
      farmerProfile = await Farmer.findOne({ user: user._id });
    }

    res.status(200).json({
      success: true,
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isVerified: user.isVerified,
      },
      farmerProfile,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Forgot Password
// @route   POST /api/auth/forgot-password
// @access  Public
exports.forgotPassword = async (req, res) => {
  try {
    const user = await User.findOne({ email: req.body.email });
    if (!user) {
      return res.status(404).json({ success: false, message: 'There is no user with that email' });
    }

    // Generate reset token
    const resetToken = crypto.randomBytes(20).toString('hex');

    // Hash token and set to resetPasswordToken field
    user.resetPasswordToken = crypto.createHash('sha256').update(resetToken).digest('hex');

    // Set expire (10 minutes)
    user.resetPasswordExpire = Date.now() + 10 * 60 * 1000;

    await user.save();

    // Reset url
    const resetUrl = `${req.protocol}://${req.get('host')}/pages/reset-password.html?token=${resetToken}`;

    const message = `You are receiving this email because you (or someone else) has requested the reset of a password. Please click on the link below:\n\n${resetUrl}\n\nIf you did not request this, please ignore this email.`;

    try {
      await sendEmail({
        email: user.email,
        subject: 'FarmDirect - Password Reset Request',
        message,
        html: `<h3>Password Reset Request</h3><p>You requested a password reset. Click the button below to reset your password:</p><a href="${resetUrl}" style="background:#2E7D32;color:#fff;padding:10px 20px;text-decoration:none;border-radius:5px;display:inline-block;">Reset Password</a>`,
      });

      res.status(200).json({ success: true, message: 'Email sent successfully!' });
    } catch (err) {
      user.resetPasswordToken = undefined;
      user.resetPasswordExpire = undefined;
      await user.save();

      return res.status(500).json({ success: false, message: 'Email could not be sent' });
    }
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Reset Password
// @route   PUT /api/auth/reset-password/:resettoken
// @access  Public
exports.resetPassword = async (req, res) => {
  try {
    // Get hashed token
    const resetPasswordToken = crypto
      .createHash('sha256')
      .update(req.params.resettoken)
      .digest('hex');

    const user = await User.findOne({
      resetPasswordToken,
      resetPasswordExpire: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid or expired reset token' });
    }

    // Set new password
    user.password = req.body.password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    user.isVerified = true; // Auto-verify on password reset if somehow not verified
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Password reset successful! You can now log in.',
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// @desc    Get Current Logged In User details
// @route   GET /api/auth/me
// @access  Private
exports.getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    let farmerProfile = null;
    if (user.role === 'farmer') {
      farmerProfile = await Farmer.findOne({ user: user._id });
    }

    res.status(200).json({
      success: true,
      user,
      farmerProfile,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
