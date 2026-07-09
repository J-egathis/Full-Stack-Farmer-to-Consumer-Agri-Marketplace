const mongoose = require('mongoose');

const FarmerSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    village: {
      type: String,
      required: [true, 'Please specify your village'],
      trim: true,
    },
    experience: {
      type: Number,
      required: [true, 'Please specify your farming experience in years'],
    },
    farmSize: {
      type: Number,
      required: [true, 'Please specify your farm size in acres'],
    },
    organicCertified: {
      type: Boolean,
      default: false,
    },
    organicCertificateUrl: {
      type: String,
      default: '',
    },
    photo: {
      type: String,
      default: 'https://images.unsplash.com/photo-1500937386664-56d15943747d?auto=format&fit=crop&w=400&q=80',
    },
    phone: {
      type: String,
      required: [true, 'Please add a contact phone number'],
    },
    address: {
      type: String,
      required: [true, 'Please add farm address'],
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [lng, lat]
        default: [77.5946, 12.9716], // Default Bengaluru coordinates
      },
    },
    ratings: {
      type: Number,
      default: 5.0,
    },
    reviewsCount: {
      type: Number,
      default: 0,
    },
    bio: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'approved', // For testing ease, let's auto-approve, can change in admin panel
    },
  },
  {
    timestamps: true,
  }
);

// Index location for geo-spatial queries (nearest farmer feature)
FarmerSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('Farmer', FarmerSchema);
